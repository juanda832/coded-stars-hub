'use client'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useCallback, useEffect, useState } from 'react'
import { GraduationCap, CalendarClock, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { mentorAreas, mentorModalities, mentoringDurations, type Mentor,type MentoringRequestView,type MentoringView } from '@/lib/mentoring'
import type { Role } from '@/lib/types'
import { parseLocalMinute } from '@/lib/academy-ui'
import { uiLanguage } from '@/lib/ui-language'
import { mentoringText as t } from './Mentoring.copy'
import Dialog from './Dialog'
import './Mentoring.css'

type Action = 'request'|'confirm'|'reschedule'|'complete'|'evaluate'
type Form = {kind:'mentor';mentor?:Mentor}|{kind:'request';mentor:Mentor}|{kind:Exclude<Action,'request'>;request:MentoringRequestView}
type Save = (body:Record<string,unknown>) => Promise<boolean>
async function api(body?:Record<string,unknown>, signal?:AbortSignal):Promise<MentoringView> {
  const response = await workspaceFetch('/api/mentoring',{cache:'no-store',signal,...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data.error==='string'?data.error:'unavailable')
  return data
}
function mentorName(mentor?:Mentor) {return mentor?t('mentorPrefix')+' '+String(mentor.number).padStart(2,'0'):'—'}
function dateLabel(value:string) {return new Intl.DateTimeFormat(uiLanguage(),{dateStyle:'medium',timeStyle:'short'}).format(new Date(value))}
function localDate(value:Date) {return new Date(value.getTime()-value.getTimezoneOffset()*60000).toISOString().slice(0,16)}

function MentorDialog({form,save,busy,error,onClose}:{form:Form;save:Save;busy:boolean;error:string;onClose:()=>void}) {
  const mentor = 'mentor' in form ? form.mentor : undefined
  const request = 'request' in form ? form.request : undefined
  const [area,setArea] = useState(mentor?.area??mentorAreas[0])
  const [modality,setModality] = useState(mentor?.modality??mentorModalities[0])
  const [availability,setAvailability] = useState(mentor?.availability??'')
  const [objective,setObjective] = useState('')
  const [startsAt,setStartsAt] = useState(()=>localDate(new Date(request?.startsAt??Date.now()+86400000)))
  const [durationMinutes,setDurationMinutes] = useState(request?.durationMinutes??30)
  const [agenda,setAgenda] = useState(request?.agenda??'')
  const [result,setResult] = useState('')
  const [rating,setRating] = useState(5)
  const [comment,setComment] = useState('')
  const [dateError,setDateError] = useState('')
  return <Dialog title={form.kind==='mentor'?t(mentor?'editMentor':'newMentor'):t(form.kind)} onClose={onClose} className="mentoring-dialog">
    <p className="mentoring-note">{t('safe')}</p>
    <form className="mentoring-form" onSubmit={async event=>{
      event.preventDefault();setDateError('')
      let body:Record<string,unknown>
      if (form.kind==='mentor') body={action:'mentor-save',id:mentor?.id,version:mentor?.version??0,area,modality,availability}
      else if (form.kind==='request') body={action:'request',mentorId:form.mentor.id,objective}
      else if (form.kind==='confirm'||form.kind==='reschedule') {
        const date=parseLocalMinute(startsAt)
        if (!date) {setDateError(t('invalid_mentor'));return}
        body={action:form.kind,id:request?.id,version:request?.version,startsAt:date.toISOString(),durationMinutes,agenda}
      } else if (form.kind==='complete') body={action:'complete',id:request?.id,version:request?.version,result}
      else body={action:'evaluate',id:request?.id,version:request?.version,rating,comment}
      if (await save(body)) onClose()
    }}>
      {form.kind==='mentor' && <>
        <label className="field-label">{t('area')}<select className="input" value={area} onChange={e=>setArea(e.target.value as Mentor['area'])}>{mentorAreas.map(value=><option key={value} value={value}>{t(value)}</option>)}</select></label>
        <label className="field-label">{t('modality')}<select className="input" value={modality} onChange={e=>setModality(e.target.value as Mentor['modality'])}>{mentorModalities.map(value=><option key={value} value={value}>{t(value)}</option>)}</select></label>
        <label className="field-label">{t('availability')}<textarea className="input" value={availability} minLength={3} maxLength={160} required rows={3} onChange={e=>setAvailability(e.target.value)}/></label>
      </>}
      {form.kind==='request'&&<><p><strong>{t('requestTarget')} {mentorName(form.mentor)}</strong> · {t(form.mentor.area)}</p><label className="field-label">{t('objective')}<textarea className="input" placeholder={t('objectiveHint')} rows={4} minLength={3} maxLength={280} required value={objective} onChange={e=>setObjective(e.target.value)}/></label></>}
      {(form.kind==='confirm'||form.kind==='reschedule')&&<>
        <p>{t('objective')}: {request?.objective}</p>
        <label className="field-label">{t('schedule')}<input className="input" type="datetime-local" value={startsAt} required onChange={e=>setStartsAt(e.target.value)}/></label><p className="mentoring-note">{t('localTime')} · {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>
        <label className="field-label">{t('duration')}<select className="input" value={durationMinutes} onChange={e=>setDurationMinutes(Number(e.target.value))}>{mentoringDurations.map(value=><option key={value}>{value}</option>)}</select></label>
        <label className="field-label">{t('agenda')}<textarea className="input" required rows={4} minLength={3} maxLength={400} value={agenda} onChange={e=>setAgenda(e.target.value)}/></label><p className="mentoring-note">{t('noContact')}</p>
      </>}
      {form.kind==='complete'&&<label className="field-label">{t('result')}<textarea className="input" rows={4} required minLength={3} maxLength={400} value={result} onChange={e=>setResult(e.target.value)}/></label>}
      {form.kind==='evaluate'&&<><label className="field-label">{t('rating')}<select className="input" value={rating} onChange={e=>setRating(Number(e.target.value))}>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label><label className="field-label">{t('comment')}<textarea className="input" rows={3} maxLength={280} value={comment} onChange={e=>setComment(e.target.value)}/></label></>}
      {(dateError||error)&&<p role="alert" className="mentoring-error">{dateError||error}</p>}
      <div className="mentoring-actions"><button type="button" className="secondary-button" onClick={onClose}>{t('close')}</button><button type="submit" className="primary" disabled={busy}>{t(form.kind==='request'?'request':'save')}</button></div>
    </form>
  </Dialog>
}

const pageSize=12
function pageStart(page:number,total:number){return Math.min(page,Math.max(0,Math.ceil(total/pageSize)-1))*pageSize}
function MentorPager({count,page,setPage,label}:{count:number;page:number;setPage:(page:number)=>void;label:string}){
  if(count<=pageSize)return null
  const start=pageStart(page,count),current=start/pageSize
  return <nav className="mentoring-pagination" aria-label={label}><button type="button" className="secondary-button" disabled={current===0} onClick={()=>setPage(current-1)}>{t('previous')}</button><span role="status" aria-live="polite">{start+1}–{Math.min(start+pageSize,count)} {t('of')} {count}</span><button type="button" className="secondary-button" disabled={start+pageSize>=count} onClick={()=>setPage(current+1)}>{t('next')}</button></nav>
}

export default function Mentoring({role}:{role:Role}) {
  const [view,setView]=useState<MentoringView|null>(null)
  const [mentorPage,setMentorPage]=useState(0),[requestPage,setRequestPage]=useState(0)
  const mentorStart=pageStart(mentorPage,view?.mentors.length??0),requestStart=pageStart(requestPage,view?.requests.length??0)
  const [form,setForm]=useState<Form|null>(null)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const admin=role==='admin'
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    setError('')
    try{const next=await api(undefined,signal);if(!signal?.aborted)setView(next)}
    catch(err){if(!signal?.aborted)setError(t(err instanceof Error?err.message:'unavailable'))}
  },[])
  useEffect(()=>{const c=new AbortController();void refresh(c.signal);return()=>c.abort()},[refresh])
  const save:Save=async body=>{
    setError('');setNotice('');if(!navigator.onLine){setError(t('offline'));return false}setBusy(true)
    try{setView(await api(body));setNotice(t('saved'));return true}
    catch(err){setError(t(err instanceof Error?err.message:'unavailable'));return false}
    finally{setBusy(false)}
  }
  const open=(value:Form)=>{setError('');setForm(value)}
  const close=()=>{setError('');setForm(null)}
  function mutate(action:string,id:string,version:number,message:string){if(window.confirm(t(message)))void save({action,id,version})}
  return <div className="mentoring-page">
    <header className="mentoring-banner">{role==='star'&&<SectionPhoto scene="workshop"/>}<div className="mentoring-icon"><GraduationCap size={24}/></div><div><div className="mentoring-demo"><ShieldCheck size={16}/>{t('demo')}</div><h1>{t('heading')}</h1><p>{t('intro')}</p></div>
      <div className="mentoring-actions">{admin&&view?.enabled&&<button type="button" className="primary" onClick={()=>open({kind:'mentor'})} disabled={busy}><Plus size={17}/>{t('newMentor')}</button>}<button type="button" className="secondary-button" onClick={()=>void refresh()}><RefreshCw size={16}/>{t('refresh')}</button></div>
    </header>
    {error&&!form&&<p role="alert" className="mentoring-error">{error}</p>}
    {notice&&<p role="status" className="mentoring-notice">{notice}</p>}
    {!view&&!error&&<p role="status">{t('loading')}</p>}
    {view&&!view.enabled&&<section className="mentoring-card"><p>{t('blocked')}</p></section>}
    {view?.enabled&&<>
      <h2>{t('roster')}</h2>
      <MentorPager count={view.mentors.length} page={mentorPage} setPage={setMentorPage} label={t('rosterPages')}/>
      <div className="mentoring-grid">{view.mentors.length===0&&<p>{t('emptyRoster')}</p>}{view.mentors.slice(mentorStart,mentorStart+pageSize).map(mentor=><article key={mentor.id} className="mentoring-card">
        <span className="mentoring-tag">{t(mentor.status)}</span><h3>{mentorName(mentor)}</h3><p><strong>{t(mentor.area)}</strong> · {t(mentor.modality)}</p>
        <p>{t('availability')}: {mentor.availability}</p>
        {mentor.status==='active'&&<div className="mentoring-actions">{admin?<><button type="button" className="secondary-button" disabled={busy} onClick={()=>open({kind:'mentor',mentor})}>{t('edit')}</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>mutate('mentor-archive',mentor.id,mentor.version,'archiveConfirm')}>{t('archive')}</button></>:
          <button type="button" className="primary" disabled={busy||view.requests.some(row=>row.mentorId===mentor.id&&['requested','confirmed'].includes(row.status))} onClick={()=>open({kind:'request',mentor})}>{t('request')}</button>}</div>}
      </article>)}</div>
      <h2>{t(admin?'requests':'myRequests')}</h2>
      <p className="mentoring-note">{t('noContact')}</p>
      <MentorPager count={view.requests.length} page={requestPage} setPage={setRequestPage} label={t('requestPages')}/>
      <div className="mentoring-grid">{view.requests.length===0&&<p>{t('emptyRequests')}</p>}{view.requests.slice(requestStart,requestStart+pageSize).map(row=><article key={row.id} className="mentoring-card">
        <span className="mentoring-tag">{t(row.status)}</span><h3>{mentorName(view.mentors.find(mentor=>mentor.id===row.mentorId))}{row.starName&&' · '+row.starName}</h3>
        <p><strong>{t('objective')}:</strong> {row.objective}</p>
        {row.startsAt&&<p className="mentoring-date"><CalendarClock size={17}/>{dateLabel(row.startsAt)} · {row.durationMinutes} min <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small></p>}
        {row.agenda&&<p><strong>{t('agenda')}:</strong> {row.agenda}</p>}
        {row.result&&<p><strong>{t('result')}:</strong> {row.result}</p>}
        {row.evaluation&&<p><strong>{t('rating')}:</strong> {row.evaluation.rating}/5 {row.evaluation.comment&&' · '+row.evaluation.comment}</p>}
        <div className="mentoring-actions">{admin?<>
          {row.status==='requested'&&<><button type="button" className="primary" disabled={busy} onClick={()=>open({kind:'confirm',request:row})}>{t('confirm')}</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>mutate('decline',row.id,row.version,'declineConfirm')}>{t('decline')}</button></>}
          {row.status==='confirmed'&&<><button type="button" className="primary" disabled={busy} onClick={()=>open({kind:'complete',request:row})}>{t('complete')}</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>open({kind:'reschedule',request:row})}>{t('reschedule')}</button><button type="button" className="secondary-button" disabled={busy} onClick={()=>mutate('cancel',row.id,row.version,'cancelConfirm')}>{t('cancelSession')}</button></>}
        </>:<>
          {['requested','confirmed'].includes(row.status)&&<button type="button" className="secondary-button" disabled={busy} onClick={()=>mutate('withdraw',row.id,row.version,'withdrawConfirm')}>{t('withdraw')}</button>}
          {row.status==='completed'&&!row.evaluation&&<button type="button" className="primary" disabled={busy} onClick={()=>open({kind:'evaluate',request:row})}>{t('evaluate')}</button>}
        </>}</div>
      </article>)}</div>
    </>}
    {form&&<MentorDialog form={form} save={save} busy={busy} error={error} onClose={close}/>}
  </div>
}
