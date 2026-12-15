'use client'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useEffect, useState } from 'react'
import { Award, ShieldCheck } from 'lucide-react'
import { systemMessage, uiLanguage, uiText } from '@/lib/ui-language'
import type { DemoCredential, DemoEvidence } from '@/lib/demo-credentials'
import Dialog from './Dialog'

type Entry = Pick<DemoCredential,'id'|'kind'|'status'|'verificationId'|'requestedAt'|'issuedAt'> &
  {history:{state:DemoCredential['status'];at:string}[]}
type Catalog = { list: Entry[]; eligible: {id:string; title:string; kind:DemoEvidence}[] }
const statuses = {requested:'Solicitada',issued:'Emitida',revoked:'Revocada'} as const
const evidence = {attendance:'Asistencia registrada',testimony:'Testimonio registrado'} as const
const mark = 'DEMOSTRACIÓN — SIN VALIDEZ OFICIAL'

export default function DemoCredentials({admin}:{admin:boolean}) {
  const [catalog,setCatalog]=useState<Catalog>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [marking,setMarking]=useState<{id:string;kind:DemoEvidence;src?:string}|null>(null)

  async function load() {
    const response=await workspaceFetch('/api/demo-credentials',{cache:'no-store'})
    const result=await response.json()
    if(!response.ok)throw new Error(result.error)
    setCatalog(result)
  }
  useEffect(()=>{void load().catch(reason=>setError(systemMessage(reason.message)))},[])
  async function save(action:string, id:string) {
    setBusy(true)
    setError('')
    try {
      const response=await workspaceFetch('/api/demo-credentials',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(action==='request'?{action,meetingId:id}:{action,id})})
      const result=await response.json()
      if(!response.ok)throw new Error(result.error)
      await load()
    } catch (reason) { setError(systemMessage(reason instanceof Error ? reason.message : 'No pudimos abrir las constancias.')) }
    finally { setBusy(false) }
  }
  async function show(record:Entry) {
    if(!record.verificationId)return
    const id=record.verificationId
    setMarking({id,kind:record.kind})
    try {
      const { toDataURL }=await import('qrcode')
      const src=await toDataURL(new URL('/verificar/'+id,window.location.origin).href,{width:232,margin:2,errorCorrectionLevel:'M'})
      setMarking(current=>current?.id===id?{...current,src}:current)
    } catch { /* The direct link remains available. */ }
  }
  const date=(value:string)=>new Intl.DateTimeFormat(uiLanguage(),{dateStyle:'medium'}).format(Date.parse(value))
  return <div className="community-page">
    <div className="page-heading"><div><h1>{uiText('Constancias de demostración')}</h1>
      <p>{uiText('Ensaya la solicitud, la revisión y la verificación con casos ficticios.')}</p></div>{!admin&&<SectionPhoto scene="arena"/>}</div>
    <p className="community-demo-mark"><ShieldCheck size={19} aria-hidden="true"/> {uiText(mark)}</p>
    {error && <p className="error" role="alert">{error}</p>}
    {!catalog&&!error&&<p role="status">{uiText('Cargando constancias…')}</p>}
    {!admin&&catalog&&<section className="community-panel"><h2>{uiText('Solicitar una constancia de prueba')}</h2>
      {catalog.eligible.length ? <ul className="community-list">{catalog.eligible.map(item=><li key={item.id}>
        <div><strong>{item.title}</strong><small>{uiText(evidence[item.kind])}</small></div>
        <button type="button" className="secondary-button" disabled={busy} onClick={()=>void save('request',item.id)}>{uiText('Solicitar constancia')}</button>
      </li>)}</ul>:<p>{uiText('Para ensayar una solicitud, usa una JDP ficticia completada con asistencia registrada.')}</p>}
    </section>}
    {catalog&&<section className="community-panel"><h2>{uiText(admin?'Solicitudes de constancia':'Mis solicitudes de constancia')}</h2>
      {catalog.list.length?<ul className="community-list">{catalog.list.map(item=><li key={item.id}>
        <div><strong>{uiText(evidence[item.kind])}</strong><small>{uiText(statuses[item.status])} · {date(item.requestedAt)}</small>
          {admin&&<details><summary>{uiText('Historial de esta constancia')}</summary><ul>{item.history.map((entry,index)=><li key={index}>{uiText(statuses[entry.state])} · {date(entry.at)}</li>)}</ul></details>}</div>
        <div className="community-actions">
          {admin&&item.status==='requested'&&<button type="button" className="primary" disabled={busy} onClick={()=>void save('issue',item.id)}>{uiText('Emitir demostración')}</button>}
          {item.verificationId&&<button type="button" className="secondary-button" onClick={()=>void show(item)}><Award size={17} aria-hidden="true"/> {uiText('Ver código QR')}</button>}
          {admin&&item.status==='issued'&&<button type="button" className="secondary-button" disabled={busy} onClick={()=>void save('revoke',item.id)}>{uiText('Revocar')}</button>}
        </div>
      </li>)}</ul>:<p>{uiText('Aún no hay solicitudes en este recorrido.')}</p>}
    </section>}
    {marking&&<Dialog title={uiText('Verificación de demostración')} onClose={()=>setMarking(null)}>
      <p className="community-demo-mark">{uiText(mark)}</p>
      <p>{uiText(evidence[marking.kind])}</p>
      {marking.src&&<img className="community-qr" src={marking.src} width={232} height={232} alt={uiText('Código QR de verificación')}/>}
      <a className="secondary-button" href={'/verificar/'+marking.id} target="_blank" rel="noopener noreferrer">{uiText('Abrir página de verificación')}</a>
    </Dialog>}
  </div>
}
