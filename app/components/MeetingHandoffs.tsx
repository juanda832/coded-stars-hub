'use client'
import { uiText } from '@/lib/ui-language'

import { useState, type FormEvent } from 'react'
import { ArrowUpRight, CalendarPlus } from 'lucide-react'
import type { HubData, MeetingHandoff } from '@/lib/types'
import { dateText } from '@/lib/meeting-utils'
import { ORLANDO_ZONE } from '@/lib/time-zones'
import { programName } from '@/lib/program-labels'
import type { HubAction } from './StarExperience'
import Dialog from './Dialog'

const empty = {schoolName:'', program:'', date:'', time:'', joinUrl:''}

export default function MeetingHandoffs({ data, busy, error, action, initiallyEditing = false }: {
  initiallyEditing?: boolean
  data: HubData
  busy: boolean
  error: string
  action: HubAction
}) {
  const owner = data.user.role === 'host'
  const [editing, setEditing] = useState(initiallyEditing && owner)
  const [selected, setSelected] = useState<MeetingHandoff>()
  const [draft, setDraft] = useState(empty)
  const items = data.meetingHandoffs ?? []
  const pending = items.filter(item => !item.meetingId)
  const visible = owner ? items : pending
  if (!owner && !pending.length) return null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!await action({action:'handoff_send', ...draft}, 'JDP enviada a coordinación.')) return
    setDraft(empty)
    setEditing(false)
  }

  return <section className="jdp-handoffs" aria-labelledby="handoff-heading">
    <div className="jdp-handoffs-header">
      <div><h2 id="handoff-heading">{owner ? uiText("Enviar JDP a coordinación") : uiText("JDP enviadas por anfitriones")}</h2>
        <p>{owner ? uiText("Comparte los datos de tu calendario para que coordinación publique la reunión.") :
          uiText("Revisa los datos que envió cada anfitrión antes de abrir la reunión a solicitudes.")}</p></div>
      {owner && <button className="primary" type="button" onClick={() => setEditing(true)}><CalendarPlus size={18}/> {uiText("Enviar JDP")}</button>}
    </div>
    {!!visible.length && <ul className="jdp-handoff-list">{visible.map(item => <li key={item.id}>
      <div><strong>{item.schoolName}</strong>
        <small>{[item.program && programName(item.program), dateText(item.startsAt, ORLANDO_ZONE, {dateStyle:'medium', timeStyle:'short'}), 'Orlando', !owner && item.hostName].filter(Boolean).join(' · ')}</small></div>
      {owner ? <span>{item.meetingId ? uiText("Publicada") : uiText("En coordinación")}</span> :
        <button type="button" className="secondary-button" onClick={() => setSelected(item)}>{uiText("Revisar")}</button>}
    </li>)}</ul>}
    {editing && <Dialog title={uiText("Enviar JDP a coordinación")} onClose={() => setEditing(false)}>
      <form className="jdp-handoff-form" onSubmit={submit}>
        <label className="field-label">{uiText("Nombre del colegio")}<input className="input" required minLength={2} maxLength={160} value={draft.schoolName} onChange={e => setDraft({...draft, schoolName:e.target.value})}/></label>
        <label className="field-label">{uiText("Programa") + " "}<span>{uiText("Opcional")}</span><input className="input" maxLength={80} value={draft.program} onChange={e => setDraft({...draft, program:e.target.value})}/></label>
        <div className="jdp-handoff-date">
          <label className="field-label">{uiText("Fecha")}<input className="input" required type="date" value={draft.date} onChange={e => setDraft({...draft, date:e.target.value})}/></label>
          <label className="field-label">{uiText("Hora de Orlando")}<input className="input" required type="time" value={draft.time} onChange={e => setDraft({...draft, time:e.target.value})}/></label>
        </div>
        <label className="field-label">{uiText("Enlace de acceso")}<input className="input" required type="url" maxLength={1000} value={draft.joinUrl} onChange={e => setDraft({...draft, joinUrl:e.target.value})}/></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{uiText("Enviar a coordinación") + " "}<ArrowUpRight size={16}/></button>
      </form>
    </Dialog>}
    {selected && <Dialog title={selected.schoolName} onClose={() => setSelected(undefined)}>
      <p>{selected.hostName} · {dateText(selected.startsAt, ORLANDO_ZONE, {dateStyle:'long',timeStyle:'short'})}{" " + uiText("de Orlando")}</p>
      {selected.program && <p>{programName(selected.program)}</p>}
      <a className="text-link" href={selected.joinUrl} target="_blank" rel="noopener noreferrer">{uiText("Comprobar enlace") + " "}<ArrowUpRight size={16}/></a>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="button" className="primary full" disabled={busy} onClick={async () => {
        if (await action({action:'handoff_publish',handoffId:selected.id},'JDP publicada. Ya puedes editar sus datos en la agenda.')) setSelected(undefined)
      }}>{uiText("Publicar JDP")}</button>
    </Dialog>}
  </section>
}
