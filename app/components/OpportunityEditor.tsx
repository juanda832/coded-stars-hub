'use client'

import { useState, type FormEvent } from 'react'
import Dialog from './Dialog'
import { programName } from '@/lib/program-labels'
import { labelFor, opportunityLabels, type OpportunityCopy } from '@/lib/opportunities-copy'
import {
  opportunityCategories, opportunityCosts, opportunityFormats, opportunityLanguages, opportunityOrigins, opportunityPrograms, type Opportunity,
} from '@/lib/opportunities'
import type { UiLanguage } from '@/lib/ui-language'

const zones = [
  ['America/La_Paz','La Paz'], ['America/New_York','Orlando / New York'], ['America/Los_Angeles','Los Angeles'],
  ['America/Mexico_City','Ciudad de México'], ['America/Sao_Paulo','São Paulo'], ['Europe/Madrid','Madrid'], ['Europe/London','London'],
  ['Europe/Paris','Paris'], ['Asia/Tokyo','Tokio / Tokyo'], ['UTC','UTC'],
] as const

export default function OpportunityEditor({item, copy, language, busy, error, onClose, onSave}: {
  item?: Opportunity
  copy: OpportunityCopy
  language: UiLanguage
  busy: boolean
  error: string
  onClose: () => void
  onSave: (payload: Record<string,unknown>) => void
}) {
  const [cost,setCost] = useState(item?.cost ?? 'unknown')
  const [origin,setOrigin] = useState(item?.origin ?? 'proposal')
  const [confirmed,setConfirmed] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const details = Object.fromEntries(new FormData(event.currentTarget))
    const submitter = (event.nativeEvent as SubmitEvent).submitter
    const status = submitter?.getAttribute('value') === 'published' ? 'published' : 'draft'
    onSave({...details, action:'save', id:item?.id, version:item?.version, status, confirmed, featured:details.featured === 'on'})
  }

  return <Dialog title={item ? copy.edit : copy.add} onClose={onClose} className="opportunity-dialog">
    <form onSubmit={submit}>
      <fieldset disabled={busy} className="opportunity-editor-fields">
        <legend>{copy.start}</legend>
        <label>{copy.editTitle}<input name="title" required minLength={4} maxLength={120} defaultValue={item?.title}/></label>
        <label>{copy.description}<textarea name="description" maxLength={1200} rows={3} defaultValue={item?.description}/></label>
        <div className="opportunity-form-grid">
          <label>{copy.organizer}<input name="organizer" maxLength={120} defaultValue={item?.organizer}/></label>
          <label>{copy.category}<select name="category" defaultValue={item?.category ?? 'workshop'}>
            {opportunityCategories.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.category[value],language)}</option>)}
          </select></label>
        </div>
      </fieldset>
      <details className="opportunity-details">
        <summary>{copy.details}</summary>
        <fieldset disabled={busy} className="opportunity-editor-fields">
          <div className="opportunity-form-grid">
            <label>{copy.deadline}<input name="deadline" type="date" defaultValue={item?.deadline}/></label>
            <label>{copy.deadlineZone}<select name="deadlineZone" defaultValue={item?.deadlineZone ?? ''} aria-describedby="opportunity-zone-help">
              <option value="">{copy.noZone}</option>
              {zones.map(([value,label]) => <option value={value} key={value}>{label}</option>)}
              {item?.deadlineZone && !zones.some(([value]) => value === item.deadlineZone) && <option value={item.deadlineZone}>{item.deadlineZone}</option>}
            </select></label>
          </div>
          <small id="opportunity-zone-help">{copy.noZoneHelp}</small>
          <div className="opportunity-form-grid">
            <label>{copy.eventDate}<input name="eventDate" type="date" defaultValue={item?.eventDate}/></label>
            <label>{copy.location}<input name="location" maxLength={140} defaultValue={item?.location}/></label>
            <label>{copy.relatedProgram}<select name="relatedProgram" defaultValue={item?.relatedProgram ?? ''}>
              {opportunityPrograms.map(value => <option key={value} value={value}>{value ? programName(value) : copy.anyProgram}</option>)}
            </select></label>
            <label>{copy.format}<select name="format" defaultValue={item?.format ?? 'unspecified'}>
              {opportunityFormats.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.format[value],language)}</option>)}
            </select></label>
            <label>{copy.language}<select name="language" defaultValue={item?.language ?? 'unspecified'}>
              {opportunityLanguages.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.language[value],language)}</option>)}
            </select></label>
            <label>{copy.cost}<select name="cost" value={cost} onChange={event => setCost(event.target.value as typeof cost)}>
              {opportunityCosts.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.cost[value],language)}</option>)}
            </select></label>
          </div>
          {cost === 'paid' && <div className="opportunity-form-grid">
            <label>{copy.amount}<input name="amount" inputMode="decimal" maxLength={16} defaultValue={item?.amount ?? ''}/></label>
            <label>{copy.currency}<input name="currency" maxLength={3} defaultValue={item?.currency}/></label>
          </div>}
          <label>{copy.requirements}<textarea name="requirements" rows={2} maxLength={600} defaultValue={item?.requirements}/></label>
        </fieldset>
      </details>
      <fieldset disabled={busy} className="opportunity-editor-fields">
        <legend>{copy.authorization}</legend>
        <label>{copy.sourceType}<select name="origin" value={origin} onChange={event => { setOrigin(event.target.value as typeof origin); setConfirmed(false) }}>
          {opportunityOrigins.map(value => <option key={value} value={value}>{labelFor(opportunityLabels.origin[value],language)}</option>)}
        </select></label>
        <label>{copy.sourceLink}<input type="url" name="sourceLink" maxLength={1500} defaultValue={item?.sourceLink} onChange={() => setConfirmed(false)}/></label>
        <label>{copy.officialLink}<input type="url" name="officialLink" maxLength={1500} defaultValue={item?.officialLink} onChange={() => setConfirmed(false)}/></label>
        <label>{copy.verification}<textarea name="verification" rows={2} maxLength={420} defaultValue={item?.editor?.verification} onChange={() => setConfirmed(false)}/></label>
        <label className="opportunity-check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>{copy.consent}</label>
        <label className="opportunity-check"><input type="checkbox" name="featured" defaultChecked={item?.featured}/>{copy.featured}</label>
      </fieldset>
      <details className="opportunity-details">
        <summary>{copy.translation}</summary>
        <fieldset disabled={busy} className="opportunity-editor-fields">
          <label>{copy.englishTitle}<input name="englishTitle" maxLength={120} defaultValue={item?.englishTitle}/></label>
          <label>{copy.englishDescription}<textarea name="englishDescription" rows={3} maxLength={1200} defaultValue={item?.englishDescription}/></label>
        </fieldset>
      </details>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="opportunity-dialog-actions">
        <button className="secondary-button" type="submit" value="draft" disabled={busy}>{item?.status === 'published' ? copy.unpublish : copy.draft}</button>
        <button className="primary" type="submit" value="published" disabled={busy || !confirmed || origin === 'proposal'}>{busy ? copy.saving : item?.status === 'published' ? copy.publishUpdate : copy.publish}</button>
      </div>
    </form>
  </Dialog>
}
