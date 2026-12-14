'use client'
import {GuidePhoto} from './StarPhotography'
import {ArrowLeft,ArrowRight,BookOpen,Check,Compass,GraduationCap} from 'lucide-react'
import {uiLanguage,uiText} from '@/lib/ui-language'
import type {HubData,Role} from '@/lib/types'
import useHomePreference from './useHomePreference'
import HubTutorial from './HubTutorial'

type GuideStep={es:string;en:string;detailEs:string;detailEn:string;section?:string;view?:string;tutorial?:'star'|'host'|'coordination'}
const steps:Record<Role,GuideStep[]>={
 star:[
  {es:'Tu espacio, a tu ritmo',en:'Your space, at your pace',detailEs:'Consulta tus reuniones, explora la Academia y guarda lo que aprendes. Tú decides cuándo participar.',detailEn:'Check your meetings, explore the Academy and keep track of what you learn. You decide when to participate.',section:'Inicio'},
  {es:'Define tus preferencias',en:'Set your preferences',detailEs:'Cambia el idioma desde la barra superior, revisa tu disponibilidad en Mi cuenta y elige intereses opcionales en Inicio.',detailEn:'Change the language from the top bar, review your availability in My account and choose optional interests on Home.',section:'Mi cuenta'},
  {es:'Encuentra una oportunidad',en:'Find an opportunity',detailEs:'Filtra las JDP y descubre talleres, proyectos o recursos en Academia. Consulta fechas y requisitos antes de solicitar.',detailEn:'Filter JDPs and explore workshops, projects or resources in the Academy. Check dates and requirements before applying.',section:'Academia'},
  {es:'Participa en una JDP',en:'Take part in a JDP',detailEs:'Envía una solicitud, espera la confirmación de coordinación, prepara tu testimonio y revisa las indicaciones. Después registra qué ocurrió.',detailEn:'Apply, wait for the coordinator’s confirmation, prepare your testimony and review the instructions. Then record what happened.',section:'Reuniones',tutorial:'star'},
 ],
 admin:[
  {es:'Tu agenda de coordinación',en:'Your coordination agenda',detailEs:'Revisa las entregas enviadas por anfitriones en Reuniones. Publica una JDP después de comprobar sus datos.',detailEn:'Review handoffs submitted by hosts under Meetings. Publish a JDP after checking its details.',section:'Reuniones'},
  {es:'Revisa y confirma',en:'Review and confirm',detailEs:'Consulta los perfiles autorizados, elige un participante de forma manual y comprueba que quede confirmado. Una JDP admite un solo Star confirmado.',detailEn:'Review authorized profiles, select a participant manually and verify the confirmation. One JDP can have only one confirmed Star.',section:'Solicitudes',tutorial:'coordination'},
  {es:'Da seguimiento a los resultados',en:'Follow up on outcomes',detailEs:'Contrasta los resultados de Stars y anfitriones, distingue la ausencia de información de una incidencia y atiende los casos pendientes.',detailEn:'Compare Star and host reports, distinguish missing information from an incident and handle pending cases.',section:'Seguimiento'},
  {es:'Coordina contenido y Academia',en:'Coordinate content and Academy',detailEs:'Gestiona talleres, proyectos, recursos y encuestas desde Academia. Publica contenido únicamente cuando esté autorizado.',detailEn:'Manage workshops, projects, resources and surveys in Academy. Publish content only when authorized.',section:'Academia'},
 ],
 host:[
  {es:'Envía una JDP',en:'Submit a JDP',detailEs:'Comparte colegio, fecha, hora de Orlando y enlace privado. Coordinación revisará la entrega antes de publicarla.',detailEn:'Provide the school, date, Orlando time and private link. Coordination will review your handoff before publishing it.',section:'Reuniones',tutorial:'host'},
  {es:'Consulta el estado y el Star',en:'Check the status and Star',detailEs:'Revisa tus reuniones asignadas y el participante confirmado. Añade indicaciones sobre la intervención y responde mensajes.',detailEn:'Check your assigned meetings and confirmed participant. Add instructions for the testimony and answer messages.',section:'Participante'},
  {es:'Registra qué ocurrió',en:'Record what happened',detailEs:'Una vez terminada la reunión, registra el resultado aunque el Star no haya tenido turno. Coordinación revisará cualquier incidencia.',detailEn:'After the meeting, record the outcome even if the Star did not get a turn. Coordination will review any issue.',section:'Resultados'},
 ]
}
export default function HubQuickStart({data,onNavigate,always=false}:{data:HubData;onNavigate:(section:string,view?:string)=>void;always?:boolean}){
 const en=uiLanguage()==='en'
 const {prefs,ready,update}=useHomePreference(data)
 const items=steps[data.user.role]
 const position=Math.min(items.length-1,prefs.step)
 const step=items[position]
 if(!ready||(!always&&(prefs.guide==='done'||prefs.guide==='skipped')))return null
 const open=prefs.guide==='open'
 function start(){update({guide:'open',step:prefs.guide==='done'?0:position})}
 return <section className="hub-quick-start" aria-labelledby="hub-guide-title">
  <header>
   <span className="hub-guide-icon"><GraduationCap size={21} aria-hidden="true"/></span>
   <div><h2 id="hub-guide-title">{en?'A quick tour of your Hub':'Una guía rápida de tu Hub'}</h2><p>{en?'Optional. Learn where your main tools are in a few steps.':'Opcional. Conoce dónde están tus herramientas en pocos pasos.'}</p></div>
   {!open&&<div className="hub-guide-actions"><button type="button" className="secondary-button" onClick={start}>{en?(prefs.step>0&&prefs.guide!=='done'?'Continue tour':'View tour'):(prefs.step>0&&prefs.guide!=='done'?'Retomar guía':'Ver guía')}<ArrowRight size={15} aria-hidden="true"/></button>{!always&&prefs.guide==='new'&&<button type="button" className="text-link" onClick={()=>update({guide:'skipped'})}>{en?'Skip':'Omitir'}</button>}</div>}
  </header>
  {open&&<div className="hub-guide-step">
   <div className="hub-guide-progress" role="status"><span>{en?'Step':'Paso'} {position+1} / {items.length}</span><span>{en?'Go at your own pace':'A tu propio ritmo'}</span></div>
   <progress max={items.length} value={position+1} aria-label={en?'Tour position':'Posición en la guía'}/>
   {data.user.role==='star'&&<GuidePhoto step={position}/>}
   <h3>{en?step.en:step.es}</h3><p>{en?step.detailEn:step.detailEs}</p>
   <div className="hub-guide-destinations">{step.section&&<button type="button" className="secondary-button" onClick={()=>{update({guide:'open',step:position});onNavigate(step.section!,step.view)}}><Compass size={16} aria-hidden="true"/>{en?'Open':'Abrir'} {uiText(step.section)}<ArrowRight size={15} aria-hidden="true"/></button>}{step.tutorial&&<HubTutorial id={step.tutorial}/>}</div>
   <div className="hub-guide-actions hub-guide-pagination"><button type="button" className="secondary-button" disabled={position===0} onClick={()=>update({step:position-1})}><ArrowLeft size={16} aria-hidden="true"/>{en?'Back':'Anterior'}</button>
    <button type="button" className="text-link" onClick={()=>update({guide:'skipped',step:position})}>{en?'Skip for now':'Omitir por ahora'}</button>
    <button type="button" className="primary" onClick={()=>position===items.length-1?update({guide:'done'}):update({step:position+1})}>{position===items.length-1?(en?'Done':'Terminar'):(en?'Next':'Siguiente')}{position===items.length-1?<Check size={16} aria-hidden="true"/>:<ArrowRight size={16} aria-hidden="true"/>}</button></div>
   <small>{en?'You can reopen this tour in Help or My account.':'Puedes retomar la guía desde Ayuda o Mi cuenta.'}</small>
  </div>}
 </section>
}
