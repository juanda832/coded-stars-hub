'use client'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useContext, useEffect, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, CalendarDays, Compass, ExternalLink, Plus, Sparkles } from 'lucide-react'
import type { HubData, Meeting } from '@/lib/types'
import type { UiLanguage } from '@/lib/ui-language'
import { dateText, meetingMeta } from '@/lib/meeting-utils'
import { programName } from '@/lib/program-labels'
import { participationState } from '@/lib/participation-state'
import { effectiveOpportunityStatus, orderedOpportunities, opportunityCategories, type Opportunity, type OpportunityStatus } from '@/lib/opportunities'
import { explainOpportunityIssue, labelFor, opportunityCopy, opportunityLabels, opportunityStatusLabel, type OpportunityCopy } from '@/lib/opportunities-copy'
import { LanguageContext } from './LanguagePicker'
import Dialog from './Dialog'
import OpportunityEditor from './OpportunityEditor'
import './opportunities.css'

const statuses = ['published','closed','draft','archived'] as const

function formattedDay(date: string, language: UiLanguage) {
  return dateText(date + 'T12:00:00Z', 'UTC', {day:'numeric', month:'short', year:'numeric'}, language)
}

function OpportunityCard({item, admin, copy, language, onEdit, onRetire}: {
  item: Opportunity; admin: boolean; copy: OpportunityCopy; language: UiLanguage
  onEdit: () => void; onRetire: (status: 'closed' | 'archived') => void
}) {
  const status = effectiveOpportunityStatus(item)
  const title = language === 'en' ? item.englishTitle || item.title : item.title
  const description = language === 'en' ? item.englishDescription || item.description : item.description
  const cost = item.cost === 'paid' && item.amount !== null && item.currency
    ? new Intl.NumberFormat(language, {style:'currency', currency:item.currency, currencyDisplay:'code'}).format(item.amount)
    : labelFor(opportunityLabels.cost[item.cost],language)
  const fields: [string,string][] = [
    [copy.organizer,item.organizer],
    [copy.relatedProgram,item.relatedProgram ? programName(item.relatedProgram) : ''],
    [copy.deadline,item.deadline ? formattedDay(item.deadline,language) : ''],
    [copy.eventDate,item.eventDate ? formattedDay(item.eventDate,language) : ''],
    [copy.format,item.format === 'unspecified' ? '' : labelFor(opportunityLabels.format[item.format],language)],
    [copy.language,item.language === 'unspecified' ? '' : labelFor(opportunityLabels.language[item.language],language)],
    [copy.location,item.location], [copy.cost,cost],
  ]
  const shownFields = fields.filter(([,value]) => value)
  return <article className="community-opportunity-card">
    <div className="community-opportunity-tags">
      <span>{labelFor(opportunityLabels.category[item.category],language)}</span>
      <span>{labelFor(opportunityLabels.origin[admin && !item.review ? 'proposal' : item.origin],language)}</span>
      <span className={status === 'published' ? 'community-opportunity-open' : ''}>{opportunityStatusLabel(status,language)}</span>
      {item.featured && status === 'published' && <span><Sparkles size={13} aria-hidden="true"/> {copy.featured}</span>}
    </div>
    <h3>{title}</h3>
    {description && <p>{description}</p>}
    <dl>{shownFields.map(([name,value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    {item.requirements && <p><strong>{copy.requirements}</strong><br/>{item.requirements}</p>}
    <div className="community-opportunity-actions">
      {status === 'published' && <a className="primary" href={item.officialLink} target="_blank" rel="noopener noreferrer">{copy.apply} <ExternalLink size={16} aria-hidden="true"/></a>}
      {item.sourceLink && <a className="text-link" href={item.sourceLink} target="_blank" rel="noopener noreferrer">{copy.officialSource} <ExternalLink size={15} aria-hidden="true"/></a>}
      {admin && <>
        <button type="button" className="secondary-button" onClick={onEdit}>{copy.edit}</button>
        {item.status === 'published' && <button type="button" className="text-link" onClick={()=>onRetire('closed')}>{copy.close}</button>}
        {item.status !== 'archived' && <button type="button" className="text-link" onClick={()=>onRetire('archived')}>{copy.archive}</button>}
      </>}
    </div>
  </article>
}

export default function OpportunityCenter({data,onOpenMeeting,zone='America/New_York'}: {
  data:HubData
  onOpenMeeting:(meeting:Meeting)=>void
  zone?:string
}) {
  const language = useContext(LanguageContext)
  const copy = opportunityCopy(language)
  const admin = data.user.role === 'admin'
  const star = data.user.role === 'star'
  const [items,setItems] = useState<Opportunity[]>([])
  const [loading,setLoading] = useState(true)
  const [reload,setReload] = useState(0)
  const [loadError,setLoadError] = useState('')
  const [saveError,setSaveError] = useState('')
  const [busy,setBusy] = useState(false)
  const [toast,setToast] = useState('')
  const [category,setCategory] = useState('')
  const [status,setStatus] = useState<OpportunityStatus|''>('published')
  const [editor,setEditor] = useState<Opportunity|'new'|null>(null)
  const [retiring,setRetiring] = useState<{item:Opportunity; status:'closed'|'archived'}|null>(null)
  const displayJdp = star && (!category || category === 'jdp') && (!status || status === 'published')

  useEffect(() => {
    const controller = new AbortController()
    let current = true
    setLoading(true)
    setLoadError('')
    void (async () => {
      try {
        const response = await workspaceFetch('/api/opportunities', {cache:'no-store',signal:controller.signal})
        const result = await response.json()
        if (!response.ok) throw new Error(result.error)
        if (current) setItems(result.items)
      } catch (error) {
        if (current) setLoadError(error instanceof Error ? error.message : 'unavailable')
      } finally { if (current) setLoading(false) }
    })()
    return () => { current = false; controller.abort() }
  }, [data.user.id, data.user.role, Boolean(data.user.reviewer), reload])

  const visible = category === 'jdp' ? [] : items.filter(item =>
    (admin || (item.status === 'published' || item.status === 'closed')) &&
    (!category || item.category === category) && (!status || effectiveOpportunityStatus(item) === status))
  const jdp = displayJdp ? data.meetings.filter(meeting =>
    participationState(meeting,data.registrations.find(item=>item.meetingId===meeting.id),Boolean(data.confirmedCounts[meeting.id])).canRequest
  ).sort((a,b)=>a.startsAt.localeCompare(b.startsAt)) : []

  async function mutate(payload: Record<string,unknown>) {
    setBusy(true)
    setSaveError('')
    setToast('')
    try {
      const response = await workspaceFetch('/api/opportunities', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)})
      const result = await response.json()
      if (!response.ok) {
        if (response.status === 409) setReload(value=>value+1)
        throw new Error(result.error)
      }
      const saved: Opportunity = result.item
      setItems(current => orderedOpportunities([...current.filter(item=>item.id!==saved.id), saved]))
      setEditor(null)
      setRetiring(null)
      setStatus(effectiveOpportunityStatus(saved))
      setCategory('')
      setToast(saved.status === 'closed' ? copy.closeSaved : saved.status === 'archived' ? copy.archiveSaved : copy.saved)
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'unavailable') }
    finally { setBusy(false) }
  }
  function dismiss() {
    if (busy) return
    setEditor(null)
    setRetiring(null)
    setSaveError('')
  }

  return <section className="community-opportunities" aria-labelledby="community-opportunity-heading">
    <header className="community-opportunity-hero">
      <div><h1 id="community-opportunity-heading">{copy.title}</h1><p>{admin ? copy.managedIntro : copy.intro}</p>
      {admin && <button type="button" className="primary" onClick={()=>{setSaveError('');setEditor('new')}}><Plus size={18} aria-hidden="true"/> {copy.add}</button>}</div>
      {star ? <SectionPhoto scene="ontario" focus="50% 54%"/> : <div className="community-opportunity-hero-image">
        <Image src="/photos/europe-flight-gallery-v1.jpg" alt="" fill sizes="(max-width: 620px) 100vw, 460px"/>
        <a href="/photo-credits" className="community-opportunity-credit">{copy.picture}</a>
      </div>}
    </header>

    <div className="community-opportunity-filters">
      <label>{copy.category}<select value={category} onChange={event=>setCategory(event.target.value)}>
        <option value="">{copy.anyCategory}</option>
        {star && <option value="jdp">{copy.jdpOption}</option>}
        {opportunityCategories.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.category[value],language)}</option>)}
      </select></label>
      {category !== 'jdp' && <label>{copy.status}<select value={status} onChange={event=>setStatus(event.target.value as typeof status)}>
        <option value="">{copy.anyStatus}</option>
        {statuses.filter(value=>admin || value==='published' || value==='closed').map(value => <option key={value} value={value}>{opportunityStatusLabel(value,language)}</option>)}
      </select></label>}
    </div>
    {toast && <p className="community-opportunity-feedback" role="status">{toast}</p>}
    {loading && category !== 'jdp' && <p role="status">{copy.loading}</p>}
    {loadError && <div className="community-opportunity-feedback"><p role="alert">{explainOpportunityIssue(loadError,language)}</p>
      <button type="button" className="secondary-button" onClick={()=>setReload(value=>value+1)}>{copy.retry}</button></div>}
    {!loading && !loadError && category !== 'jdp' && !visible.length && <div className="community-opportunity-empty">
      <Compass size={28} aria-hidden="true"/><div><h2>{copy.emptyTitle}</h2><p>{admin ? copy.emptyAdmin : star ? copy.emptyStar : copy.emptyHost}</p></div>
    </div>}
    {visible.length > 0 && <div className="community-opportunity-grid">{visible.map(item =>
      <OpportunityCard key={item.id} item={item} admin={admin} copy={copy} language={language}
        onEdit={()=>{setSaveError('');setEditor(item)}} onRetire={status=>{setSaveError('');setRetiring({item,status})}}/>
    )}</div>}
    {displayJdp && <section className="community-jdp" aria-labelledby="opportunity-jdp-title">
      <h2 id="opportunity-jdp-title">{copy.jdp}</h2><p>{copy.jdpIntro}</p>
      {!jdp.length ? <p>{copy.noJdp}</p> : <ul>{jdp.map(meeting => <li key={meeting.id}>
        <span className="community-jdp-icon"><CalendarDays size={20} aria-hidden="true"/></span>
        <div><h3>{meeting.title}</h3><p>{meetingMeta(meeting)} · <time dateTime={meeting.startsAt}>{dateText(meeting.startsAt,zone,{dateStyle:'medium',timeStyle:'short'},language)}</time></p></div>
        <button type="button" className="secondary-button" onClick={()=>onOpenMeeting(meeting)}>{copy.meeting} <ArrowRight size={15} aria-hidden="true"/></button>
      </li>)}</ul>}
    </section>}
    {editor && <OpportunityEditor key={editor === 'new' ? 'new' : editor.id} item={editor==='new' ? undefined : editor}
      copy={copy} language={language} busy={busy} error={saveError ? explainOpportunityIssue(saveError,language) : ''} onClose={dismiss} onSave={data=>void mutate(data)}/>}
    {retiring && <Dialog title={retiring.status === 'closed' ? copy.closeQuestion : copy.archiveQuestion} onClose={dismiss} className="opportunity-dialog">
      <p>{retiring.item.title}</p><p>{retiring.status === 'closed' ? copy.closeNote : copy.archiveNote}</p>
      {saveError && <p className="error" role="alert">{explainOpportunityIssue(saveError,language)}</p>}
      <div className="opportunity-dialog-actions">
        <button type="button" className="secondary-button" disabled={busy} onClick={dismiss}>{copy.cancel}</button>
        <button type="button" className="primary" disabled={busy} onClick={()=>void mutate({action:'transition',id:retiring.item.id,version:retiring.item.version,status:retiring.status})}>
          {busy ? copy.saving : retiring.status === 'closed' ? copy.close : copy.archive}</button>
      </div>
    </Dialog>}
  </section>
}
