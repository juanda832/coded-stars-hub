'use client'
import {workspaceFetch} from '@/lib/workspace-fetch'
import { systemMessage, uiLanguage, uiPhrase, uiText } from '@/lib/ui-language'
import {useId,useState,type KeyboardEvent} from 'react'
import {ArrowRight,Check,CheckCircle2,CalendarDays,Presentation,UserRound,Users,MessageSquarePlus} from 'lucide-react'
import type {HubData,PresentationOutcome,Role} from '@/lib/types'
import {routeHash} from '@/lib/navigation'
import {permittedReviewTour,reviewTourSteps,reviewTourPosition,type ReviewTour} from '@/lib/review-tour'
import './guided-review.css'
import type {HubAction} from './StarExperience'

const labels={get admin() { return uiText("Administración") },get host() { return uiText("Anfitrión") },star:'Coded Star'}
const checklists:Record<Role,string[]>={
 admin:['Crear una JDP con colegio, fecha, hora de Orlando y enlace. Dejar el programa vacío.','Revisar varios solicitantes y confirmar manualmente a uno.','Comprobar que no se puede confirmar a un segundo Star.','Revisar el seguimiento y publicar una novedad para el equipo.'],
 host:['Enviar los cinco datos de una JDP a coordinación y comprobar su estado.','Abrir una reunión propia y revisar la fecha, el horario y las indicaciones.','Ver el Star confirmado, sin acceso a los demás candidatos.','Responder una pregunta y actualizar las indicaciones.','Completar el seguimiento cuando termine la reunión.'],
 star:['Cambiar la zona horaria y encontrar una reunión.','Enviar una solicitud y comprobar que queda en revisión.','Revisar una confirmación y encontrar el enlace de acceso.','Hacer una pregunta y completar el seguimiento después de la reunión.'],
}
export async function openReview(role:Role|'exit',onError:(message:string)=>void,{prepareWalkthrough,prepareTour,presentationId,meetingId,finishCase,showResults,showPreparation}:{prepareWalkthrough?:PresentationOutcome;prepareTour?:ReviewTour;presentationId?:string;meetingId?:string;finishCase?:boolean;showResults?:boolean;showPreparation?:boolean}={}) {
 try{
  const response=await workspaceFetch('/api/review-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role,...(prepareWalkthrough?{prepareWalkthrough}:{}),...(prepareTour?{prepareTour}:{}),...(finishCase?{finishCase:meetingId}:{})})})
  const result=await response.json();if(!response.ok)throw new Error(result.error)
  const caseId=role==='exit'?undefined:result.meetingId||meetingId
  const params=new URLSearchParams({recorrido:role})
  if(caseId)params.set('caso',caseId)
  if(role!=='exit'&&prepareTour)params.set('tour',prepareTour)
  if(role!=='exit'&&(result.presentationId||presentationId))params.set('demostracion',result.presentationId||presentationId)
  const section=role==='exit'?'Revisión beta':finishCase||showResults?'Seguimiento':showPreparation?'Preparación':caseId?(role==='admin'?'Solicitudes':'Reuniones'):(result.presentationId||presentationId)?'Reuniones':'Inicio'
  const target='/?'+params.toString()+routeHash(section)
  // Closing from Coordination can change only the hash. A hash navigation
  // alone would display the pre-closure snapshot until the next refresh.
  if(finishCase && window.location.search==='?'+params.toString()){
   window.history.replaceState(null,'',target)
   window.location.reload()
  }else window.location.assign(target)
 }catch(error){onError(systemMessage(error instanceof Error?error.message:'No pudimos cambiar de recorrido.'))}
}
const presentationProfiles = [
 { role: 'star', label: 'Coded Star' },
 { role: 'admin', get label() { return uiText("Coordinación") } },
 { role: 'host', get label() { return uiText("Anfitrión") } },
] as const

export function ReviewBanner({data,action}:{data:HubData;action:HubAction}) {
 const [busy,setBusy]=useState(false),[error,setError]=useState('')
 const [caseId]=useState(()=>typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('caso'))
 const [presentationId]=useState(()=>typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('demostracion'))
 if(!data.user.reviewer)return null
 const presentation=data.presentationCases?.find(record=>record.id===presentationId)
 const meeting=data.meetings.find(item=>item.id===(presentation?.meetingId||caseId))
 const tour=typeof window==='undefined'?undefined:permittedReviewTour(new URLSearchParams(window.location.search).get('tour'),data.user.role)
 async function change(role:Role|'exit'){
  setBusy(true);setError('');await openReview(role,setError,{meetingId:meeting?.id,presentationId:presentation?.id});setBusy(false)
 }
 async function showClosure(){
  if(!meeting)return
  setBusy(true);setError('')
  await openReview('admin',setError,{meetingId:meeting.id,finishCase:meeting.status!=='completed',showResults:true,presentationId:presentation?.id})
  setBusy(false)
 }
 if(tour&&!presentation&&!caseId)return <GuidedReviewBanner tour={tour} busy={busy} error={error} onExit={()=>void change('exit')}/>
 if(presentation&&!presentation.meetingId)return <aside className="review-demo-banner" aria-label={uiText("Caso de demostración")} aria-busy={busy}>
  <div className="review-demo-title"><span>{uiText("Demostración · Datos ficticios")}</span><b>{presentation.schoolName}</b></div>
  <button type="button" className="secondary-button review-demo-exit" disabled={busy} onClick={()=>void change('exit')}>{uiText("Volver a mi cuenta")}</button>
  <div className="review-demo-draft">
   {!presentation.handoffId&&data.user.role==='host'?<>
    <p>{uiPhrase("Orlando · {0} · {1} (hora de Orlando) · Enlace ficticio", [presentation.date,presentation.time])}</p>
    <button type="button" className="primary" disabled={busy} onClick={async()=>{
     setBusy(true)
     await action({action:'handoff_send',presentationId:presentation.id},'JDP enviada a coordinación.')
     setBusy(false)
    }}>{uiText("Enviar JDP a coordinación")}</button>
   </>:presentation.handoffId&&data.user.role==='host'?
    <button type="button" className="primary" disabled={busy} onClick={()=>void change('admin')}>{uiText("Revisar como coordinación")}</button>:
    <p>{uiText("Revisa la JDP enviada y publícala para abrir las solicitudes.")}</p>}
   {error&&<p className="error" role="alert">{error}</p>}
  </div>
 </aside>
 if(meeting)return <aside className="review-demo-banner" aria-label={uiText("Caso de demostración")} aria-busy={busy}>
  <div className="review-demo-title"><span>{uiText("Demostración · Datos ficticios")}</span><b>{meeting.title}</b></div>
  <button type="button" className="secondary-button review-demo-exit" disabled={busy} onClick={()=>void change('exit')}>{uiText("Volver a mi cuenta")}</button>
  <div className="review-demo-roles" role="group" aria-label={uiText("Cambiar perfil del caso")}>
   {presentationProfiles.map(({role,label})=><button type="button" key={role} aria-pressed={data.user.role===role}
    disabled={busy} onClick={()=>void change(role)}>{label}</button>)}
  </div>
  {data.user.role==='star'&&meeting.status==='scheduled'&&!!data.confirmedCounts[meeting.id]&&<button type="button" className="primary review-demo-results"
   disabled={busy} onClick={async()=>{setBusy(true);setError('');await openReview('star',setError,{meetingId:meeting.id,showPreparation:true,presentationId:presentation?.id});setBusy(false)}}>{uiText("Preparar mi testimonio")}</button>}
  {meeting.status!=='cancelled'&&!!data.confirmedCounts[meeting.id]&&<button type="button" className="secondary-button review-demo-results"
   disabled={busy} onClick={()=>void showClosure()}>{meeting.status==='completed'?uiText("Ver seguimiento del caso"):uiText("Simular el cierre de la JDP")} <ArrowRight size={16} aria-hidden="true"/></button>}
  {error&&<p className="error" role="alert">{error}</p>}
 </aside>
 return <aside className="review-session-banner" aria-label={uiText("Recorrido de prueba")}>
  <div><b>{uiText("Recorrido de prueba ·") + " "}{labels[data.user.role]}</b><p>{uiText("Datos ficticios en tu espacio de prueba.")}</p>{error&&<p role="alert">{error}</p>}</div>
  <label><span className="sr-only">{uiText("Cambiar perfil de prueba")}</span><select aria-label={uiText("Cambiar perfil de prueba")} value={data.user.role} disabled={busy} onChange={e=>void change(e.target.value as Role)}>
   {(['admin','host','star'] as const).map(role=><option value={role} key={role}>{labels[role]}</option>)}
  </select></label>
  <button type="button" className="secondary-button" disabled={busy} onClick={()=>void change('exit')}>{uiText("Volver a mi cuenta")}</button>
 </aside>
}
function GuidedReviewBanner({tour,busy,error,onExit}:{tour:ReviewTour;busy:boolean;error:string;onExit:()=>void}){
 const en=uiLanguage()==='en',items=reviewTourSteps(tour)
 const active=typeof window==='undefined'?0:reviewTourPosition(tour,window.location.hash)
 const current=items[active]
 const link=(index:number)=>routeHash(items[index].section,items[index].view)
 return <aside className="guided-review-banner" aria-label={en?'Guided fictional review':'Recorrido guiado ficticio'}>
  <div className="guided-review-head"><div><span>{en?'DEMO · FICTIONAL DATA':'DEMO · DATOS FICTICIOS'}</span><b>{tour==='star'?(en?'Star tour · 3 min':'Recorrido Star · 3 min'):(en?'Institutional tour · 5 min':'Recorrido institucional · 5 min')}</b></div><button className="secondary-button" type="button" disabled={busy} onClick={onExit}>{uiText('Volver a mi cuenta')}</button></div>
  {current?<><p role="status"><strong>{en?'Step':'Paso'} {active+1} / {items.length} · {current.title[en?1:0]}</strong><br/>{current.hint[en?1:0]}</p><div className="guided-review-actions">{active>0&&<a className="secondary-button" href={link(active-1)}>{en?'Previous':'Anterior'}</a>}{active<items.length-1?<a className="primary" href={link(active+1)}>{en?'Next step':'Siguiente paso'} <ArrowRight size={16} aria-hidden="true"/></a>:<button type="button" className="primary" disabled={busy} onClick={onExit}>{en?'Finish tour':'Terminar recorrido'}</button>}</div></>:<p>{en?'You are outside the suggested steps.':'Estás fuera de los pasos sugeridos.'} <a className="text-link" href={link(0)}>{en?'Return to the tour':'Retomar recorrido'}</a></p>}
  <details><summary>{en?'See all steps':'Ver todos los pasos'}</summary><nav aria-label={en?'Tour steps':'Pasos del recorrido'}>{items.map((step,index)=><a key={index} href={link(index)} aria-current={index===active?'step':undefined}>{index+1}. {step.title[en?1:0]}</a>)}</nav></details>
  {error&&<p role="alert" className="error">{error}</p>}
 </aside>
}
const reviewTabs = [
 ['guide', 'Cómo empezar'],
 ['tests', 'Qué probar'],
 ['contributions', 'Errores e ideas'],
] as const
type ReviewTab = typeof reviewTabs[number][0]

export default function BetaReview({data,busy,error,action}:{data:HubData;busy:boolean;error:string;action:HubAction}) {
 const [tab,setTab]=useState<ReviewTab>('guide'),[role,setRole]=useState<Role>(data.user.role)
 const [checked,setChecked]=useState<string[]>([]),[starting,setStarting]=useState(false),[reviewError,setReviewError]=useState('')
 const [filter,setFilter]=useState('all'),[form,setForm]=useState(()=>({kind:'error',title:'',detail:'',section:'',requestId:crypto.randomUUID()}))
 const id=useId(),contributions=data.betaContributions||[],admin=data.user.role==='admin'
 const canStart=admin&&!data.user.reviewer&&!data.accountPolicy?.allowReal
 async function start(profile:Role,prepareWalkthrough?:PresentationOutcome,prepareTour?:ReviewTour){setStarting(true);setReviewError('');await openReview(profile,setReviewError,{prepareWalkthrough,prepareTour});setStarting(false)}
 function selectTab(next: ReviewTab, focus = false) {
  setTab(next)
  if (focus) document.getElementById(id+'-tab-'+next)?.focus()
 }
 function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  const last = reviewTabs.length - 1
  let next: number
  switch(event.key) {
   case 'ArrowLeft': next=index===0?last:index-1; break
   case 'ArrowRight': next=index===last?0:index+1; break
   case 'Home': next=0; break
   case 'End': next=last; break
   default: return
  }
  event.preventDefault()
  selectTab(reviewTabs[next][0], true)
 }
 const visible=contributions.filter(item=>filter==='all'||item.status===filter)
 return <>
  <div className="page-heading"><div><h1>{uiText("Revisión de la beta")}</h1><p>{uiText("Probemos el Hub y reunamos los cambios en un solo lugar.")}</p></div></div>
  <div className="beta-tabs" role="tablist" aria-label={uiText("Revisión de la beta")}>{reviewTabs.map(([key,label],index)=>
   <button type="button" role="tab" tabIndex={tab===key?0:-1} aria-selected={tab===key}
    aria-controls={id+'-'+key} id={id+'-tab-'+key} key={key} onClick={()=>selectTab(key)} onKeyDown={event=>moveTab(event,index)}>
    {uiText(label)}{key==='contributions'&&contributions.length>0&&<span>{contributions.length}</span>}
   </button>
  )}</div>
  <section className="beta-panel" role="tabpanel" tabIndex={0} id={id+'-'+tab} aria-labelledby={id+'-tab-'+tab}>
   {tab==='guide'&&<>
    <div className="beta-presentation">
     <div className="beta-presentation-icon" aria-hidden="true"><Presentation size={26}/></div>
     <div>
      <span className="guided-review-kicker">{uiLanguage()==='en'?'OPERATIONS · 5 MIN':'OPERACIÓN · 5 MIN'}</span>
      <h2>{uiText("De la solicitud al testimonio")}</h2>
      <p>{uiText("El Hub reúne la agenda de Jornadas de Padres, las solicitudes de los Stars y el seguimiento de cada reunión.")}</p>
      {canStart&&<div className="beta-demo-options">
       <button className="primary" type="button" disabled={starting||busy} onClick={()=>void start('host','incident')}>
        {uiText("Caso: el Star se queda sin turno")} <ArrowRight size={17} aria-hidden="true"/>
       </button>
       <button className="secondary-button" type="button" disabled={starting||busy} onClick={()=>void start('host','success')}>
        {uiText("Caso: el Star comparte su experiencia")} <ArrowRight size={17} aria-hidden="true"/>
       </button>
      </div>}
      <small>{uiText("Los ejemplos de la demostración están separados del espacio compartido.")}</small>
      {reviewError&&<p className="error" role="alert">{reviewError}</p>}
     </div>
    </div>
    {canStart&&<div className="guided-review-options">
      <article><span className="guided-review-kicker">{uiLanguage()==='en'?'STAR · 3 MIN':'STAR · 3 MIN'}</span><h3>{uiLanguage()==='en'?'Life as a Star':'La experiencia del Star'}</h3><p>{uiLanguage()==='en'?'Home, opportunities, Academy, media, journey and installation.':'Inicio, oportunidades, Academia, experiencias, trayectoria e instalación.'}</p><button className="secondary-button" type="button" disabled={starting||busy} onClick={()=>void start('star',undefined,'star')}>{uiLanguage()==='en'?'Open Star tour':'Abrir recorrido Star'} <ArrowRight size={16} aria-hidden="true"/></button></article>
      <article><span className="guided-review-kicker">{uiLanguage()==='en'?'INSTITUTIONAL · 5 MIN':'INSTITUCIONAL · 5 MIN'}</span><h3>{uiLanguage()==='en'?'Academy and reporting':'Academia e informes'}</h3><p>{uiLanguage()==='en'?'Coordination, workshops, projects, cohorts, resources, surveys and reports.':'Coordinación, talleres, proyectos, generaciones, recursos, encuestas e informes.'}</p><button className="secondary-button" type="button" disabled={starting||busy} onClick={()=>void start('admin',undefined,'institutional')}>{uiLanguage()==='en'?'Open institutional tour':'Abrir recorrido institucional'} <ArrowRight size={16} aria-hidden="true"/></button></article>
    </div>}
    <div className="beta-presentation-roles" aria-label={uiText("Qué hace cada perfil")}>
     <article><CalendarDays size={21} aria-hidden="true"/><h3>{uiText("Coordinación")}</h3><p>{uiText("Registra la JDP, revisa las solicitudes y confirma a un solo Star.")}</p></article>
     <article><Users size={21} aria-hidden="true"/><h3>Coded Star</h3><p>{uiText("Ve el horario local, solicita participar y prepara su testimonio al quedar confirmado.")}</p></article>
     <article><UserRound size={21} aria-hidden="true"/><h3>{uiText("Anfitrión")}</h3><p>{uiText("Consulta quién fue seleccionado y registra el resultado de la reunión.")}</p></article>
    </div>
    {canStart&&<details className="beta-presentation-profiles">
     <summary>{uiText("Abrir un perfil de prueba")}</summary>
     <div>{(['admin','star','host'] as const).map(profile=><button className="secondary-button" type="button" disabled={starting||busy} key={profile} onClick={()=>void start(profile)}>{labels[profile]} <ArrowRight size={16} aria-hidden="true"/></button>)}</div>
    </details>}
   </>}
   {tab==='tests'&&<>
    <div className="beta-test-heading"><div><h2>{uiText("Una prueba de principio a fin")}</h2><p>{uiText("Prueba en computadora y celular. Estas marcas sirven como lista personal durante esta sesión.")}</p></div><label>{uiText("Perfil")}<select aria-label={uiText("Lista de pruebas por perfil")} value={role} onChange={e=>setRole(e.target.value as Role)}>{(['admin','host','star'] as const).map(item=><option value={item} key={item}>{labels[item]}</option>)}</select></label></div>
    <div className="beta-checklist">{checklists[role].map((text,index)=>{const key=role+index;return <label key={key} className={checked.includes(key)?'complete':''}><input type="checkbox" checked={checked.includes(key)} onChange={()=>setChecked(items=>items.includes(key)?items.filter(item=>item!==key):[...items,key])}/><span>{uiText(text)}</span>{checked.includes(key)&&<Check size={18}/>}</label>})}</div>
    <div className="beta-test-footer"><CheckCircle2 size={20}/><p>{uiText("Si algo falla, anota la sección y los pasos. Vuelve a tu cuenta antes de registrar el aporte.")}</p><button className="secondary-button" onClick={()=>selectTab('contributions', true)}>{uiText("Registrar un aporte")}</button></div>
   </>}
   {tab==='contributions'&&(data.user.reviewer?<div className="beta-return-note"><MessageSquarePlus size={28}/><h2>{uiText("Guarda tu aporte desde tu cuenta")}</h2><p>{uiText("Sal del recorrido con «Volver a mi cuenta». Así el equipo recibirá el reporte con tu nombre y los datos de prueba seguirán separados.")}</p></div>:<>
    <div className="beta-contribution-layout"><form className="beta-contribution-form" onSubmit={async event=>{event.preventDefault();if(await action({action:'beta_contribution',...form},'Aporte guardado. El equipo podrá revisarlo.'))setForm({kind:'error',title:'',detail:'',section:'',requestId:crypto.randomUUID()})}}><fieldset disabled={busy}><legend>{uiText("¿Qué encontraste?")}</legend><label htmlFor={id+'-kind'}>{uiText("Tipo de aporte")}</label><select id={id+'-kind'} value={form.kind} onChange={e=>setForm({...form,kind:e.target.value})}><option value="error">{uiText("Un error")}</option><option value="suggestion">{uiText("Una mejora")}</option><option value="idea">{uiText("Una idea")}</option></select><label htmlFor={id+'-title'}>{uiText("Título")}</label><input id={id+'-title'} required minLength={4} maxLength={100} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder={uiText("Por ejemplo: no encuentro el enlace de mi reunión")}/><label htmlFor={id+'-section'}>{uiText("¿En qué sección?") + " "}<span>{uiText("Opcional")}</span></label><input id={id+'-section'} maxLength={80} value={form.section} onChange={e=>setForm({...form,section:e.target.value})} placeholder={uiText("Reuniones, solicitudes, cuenta…")}/><label htmlFor={id+'-detail'}>{uiText("Cuéntanos qué pasó")}</label><textarea id={id+'-detail'} required minLength={10} maxLength={1500} rows={5} value={form.detail} onChange={e=>setForm({...form,detail:e.target.value})} placeholder={uiText("Qué hiciste, qué esperabas y qué apareció. Puedes indicar si usabas celular o computadora.")}/>{error&&<p className="error" role="alert">{error}</p>}<button className="primary">{busy?uiText("Guardando…"):uiText("Guardar aporte")} <MessageSquarePlus size={17}/></button></fieldset></form>
    <div className="beta-contributions"><div className="beta-contributions-heading"><h2>{admin?uiText("Aportes del equipo"):uiText("Mis aportes")}</h2><select aria-label={uiText("Filtrar aportes")} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{uiText("Todos")}</option><option value="new">{uiText("Nuevos")}</option><option value="reviewing">{uiText("En revisión")}</option><option value="resolved">{uiText("Resueltos")}</option></select></div>{visible.length?visible.map(item=><article key={item.id}><div className="beta-contribution-meta"><span>{{error:'Error',suggestion:'Mejora',idea:'Idea'}[item.kind]}</span><small>{item.authorName} · {labels[item.authorRole]}</small></div><h3>{item.title}</h3>{item.section&&<small>{uiText("Sección:") + " "}{item.section}</small>}<p>{item.detail}</p>{admin?<label className="beta-contribution-status">{uiText("Estado")}<select aria-label={uiText("Estado de") + " "+item.title} disabled={busy} value={item.status} onChange={e=>void action({action:'beta_review',contributionId:item.id,version:item.version,status:e.target.value},'Estado del aporte actualizado.')}><option value="new">{uiText("Nuevo")}</option><option value="reviewing">{uiText("En revisión")}</option><option value="resolved">{uiText("Resuelto")}</option></select></label>:<span className="beta-own-status">{{new:'Nuevo',reviewing:'En revisión',resolved:'Resuelto'}[item.status]}</span>}</article>):<div className="beta-contributions-empty"><MessageSquarePlus size={26}/><h3>{contributions.length?uiText("Sin aportes con ese estado"):uiText("El primer aporte puede ser el tuyo")}</h3><p>{uiText("Los errores, sugerencias e ideas quedarán aquí para que el equipo los revise.")}</p></div>}</div></div>
   </>)}
  </section>
 </>
}
