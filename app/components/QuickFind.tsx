'use client'
import { uiText, uiLanguage } from '@/lib/ui-language'
import {useEffect,useRef,useState} from 'react'
import {ArrowRight,CalendarDays,Search,X,GraduationCap,type LucideIcon} from 'lucide-react'
import type {Meeting,Role} from '@/lib/types'
import {dateText,friendlyDay,isActiveMeeting,meetingMeta} from '@/lib/meeting-utils'
import Dialog from './Dialog'
import {academySearchViews} from '@/lib/navigation'

type Destination={label:string;icon:LucideIcon}
type SearchDestination=Destination&{section:string;view?:string;display:string;hint:string;keywords:string}
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es')
const labels:Record<string,string>={get Asistente() { return uiText("Ayuda") },get Participante() { return uiText("Participantes confirmados") }}
const hints:Record<string,string>={Reuniones:'Agenda, colegios y horarios',Solicitudes:'Revisar candidatos y confirmar',Cuentas:'Stars, anfitriones y accesos',Seguimiento:'Resultados de las JDP',Estadísticas:'Participaciones y resultados',Mensajes:'Preguntas, indicaciones y novedades',Publicaciones:'Noticias y contenido del equipo','Mis solicitudes':'Confirmaciones y solicitudes en revisión',Preparación:'Preparar mi historia','Mi cuenta':'Perfil y Google Calendar','Revisión beta':'Guía y aportes del equipo',Asistente:'Resolver una duda',Participante:'Stars asignados a mis reuniones',Resultados:'Registrar cómo fue la reunión','Mi experiencia':'Contar cómo fue mi JDP'}

const academyCopy:Record<string,[string,string,string,string]>={Talleres:['Talleres y actividades','Workshops and activities','Agenda y cupos','Schedule and registrations'],Recursos:['Biblioteca académica','Academic library','Materiales y favoritos','Learning resources and favorites'],Proyectos:['Proyectos internacionales','International projects','Equipos, hitos y entregas','Teams, milestones and deliverables'],Generaciones:['Generaciones','Generations','Tu generación y registros','Cohorts and records'],Encuestas:['Encuestas','Surveys','Comparte tu opinión','Share your feedback'],Mentorías:['Mentorías de demostración','Demo mentoring','Recorrido ficticio','Fictional walkthrough']}
export default function QuickFind({destinations,role,demoRecords,meetings,zone,onNavigate,onMeeting}:{destinations:Destination[];role:Role;demoRecords:boolean;meetings:Meeting[];zone:string;onNavigate:(section:string,view?:string)=>void;onMeeting:(meeting:Meeting)=>void}){
 const en=uiLanguage()==='en'

 const [open,setOpen]=useState(false),[query,setQuery]=useState('')
 const resultsRef=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLInputElement>(null)
 useEffect(()=>{if(open)inputRef.current?.focus()},[open])
 useEffect(()=>{
  function shortcut(event:KeyboardEvent){
   if((event.metaKey||event.ctrlKey)&&!event.altKey&&!event.repeat&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){event.preventDefault();setQuery('');setOpen(true)}
  }
  window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut)
 },[])
 const terms=normalize(query.trim()).split(/\s+/).filter(Boolean)
 const matches=(value:string)=>terms.every(term=>normalize(value).includes(term))
 // Both lists come from the current role's already-authorized Hub snapshot.
 const mainDestinations:SearchDestination[]=destinations.filter(item=>item.label!=='Inicio').map(item=>({...item,section:item.label,display:uiText(labels[item.label]||item.label),hint:uiText(hints[item.label]||''),keywords:item.label+' '+(hints[item.label]||'')}))
 const subDestinations:SearchDestination[]=academySearchViews(role,demoRecords).map(view=>{const text=academyCopy[view];return {label:view,section:'Academia',view,icon:GraduationCap,display:text[en?1:0],hint:text[en?3:2],keywords:view+' '+text.join(' ')}})
 const shortcuts=[...mainDestinations,...subDestinations].filter(item=>matches(item.keywords+' '+item.display+' '+item.hint))
 const sections=terms.length?shortcuts:mainDestinations.slice(0,5)
 const found=meetings.filter(meeting=>terms.length?matches([meeting.title,meeting.schoolName,meeting.program,meetingMeta(meeting),meeting.host].filter(Boolean).join(' ')):isActiveMeeting(meeting)).toSorted((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))
 const visibleMeetings=terms.length?found:found.slice(0,3)
 const count=sections.length+visibleMeetings.length
 function navigate(section:string,view?:string){setOpen(false);onNavigate(section,view)}
 function meeting(meeting:Meeting){setOpen(false);onMeeting(meeting)}
 function move(event:React.KeyboardEvent){
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);return}
  if(!['ArrowDown','ArrowUp'].includes(event.key))return
  const buttons=Array.from(resultsRef.current?.querySelectorAll<HTMLButtonElement>('button')||[])
  if(!buttons.length)return
  event.preventDefault();const index=buttons.indexOf(document.activeElement as HTMLButtonElement)
  const next=index<0?(event.key==='ArrowDown'?0:buttons.length-1):(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length
  buttons[next]?.focus()
 }
 return <>
  <button className="hub-quick-find" aria-label={uiText("Buscar en el Hub")+" · ⌘ / Ctrl K"} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" title={uiText("Buscar en el Hub · Ctrl/⌘ K")} onClick={()=>{setQuery('');setOpen(true)}}><Search size={17}/><span>{uiText("Buscar en el Hub")}</span><kbd>⌘ / Ctrl K</kbd></button>
  {open&&<Dialog title={uiText("¿Qué estás buscando?")} onClose={()=>setOpen(false)} className="quick-find-dialog">
   <form className="quick-find-form" onSubmit={event=>{event.preventDefault();if(sections[0])navigate(sections[0].section,sections[0].view);else if(visibleMeetings[0])meeting(visibleMeetings[0])}} onKeyDown={move}>
    <label className="quick-find-input"><Search size={21}/><input ref={inputRef} autoFocus type="search" autoComplete="off" aria-label={uiText("Buscar una reunión o herramienta")} placeholder={uiText("Colegio, programa o herramienta…")} maxLength={120} value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button type="button" aria-label={uiText("Limpiar búsqueda")} onClick={()=>{setQuery('');inputRef.current?.focus()}}><X size={17}/></button>}</label>
    <div className="quick-find-results" ref={resultsRef}>
     {!!sections.length&&<section aria-label={uiText("Herramientas")}><h3>{terms.length?uiText("Herramientas"):uiText("Accesos rápidos")}</h3>{sections.map(({label,section,view,display,hint,icon:Icon})=><button type="button" key={section+":"+label} onClick={()=>navigate(section,view)}><span className="quick-result-icon"><Icon size={19} aria-hidden="true"/></span><span><b>{display}</b>{hint&&<small>{hint}</small>}</span><ArrowRight size={17} aria-hidden="true"/></button>)}</section>}
     {!!visibleMeetings.length&&<section aria-label={uiText("Reuniones encontradas")}><h3>{terms.length?uiText("Reuniones"):uiText("En la agenda")}</h3>{visibleMeetings.map(item=><button type="button" key={item.id} onClick={()=>meeting(item)}><span className="quick-result-icon meeting"><CalendarDays size={19}/></span><span><b>{item.title.replace(/^JDP · /,'')}</b><small>{friendlyDay(item.startsAt,zone)} · {dateText(item.startsAt,zone,{hour:'2-digit',minute:'2-digit'})} · {meetingMeta(item)}</small></span><ArrowRight size={17}/></button>)}</section>}
     {!count&&<div className="quick-find-empty"><Search size={27}/><b>{uiText("No encontramos coincidencias")}</b><p>{uiText("Prueba el nombre del colegio, un programa o «Mi cuenta».")}</p></div>}
    </div>
    <div className="quick-find-footer"><span role="status" aria-live="polite">{terms.length?`${count} ${en?(count===1?'result':'results'):(count===1?'resultado':'resultados')}`:uiText("Tus herramientas y reuniones")}</span><span><kbd>↑</kbd><kbd>↓</kbd>{" " + uiText("explorar") + " "}<kbd>Esc</kbd>{" " + uiText("cerrar")}</span></div>
   </form>
  </Dialog>}
 </>
}
