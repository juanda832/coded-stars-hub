'use client'
import { uiLanguage,uiPhrase,uiText } from '@/lib/ui-language'
import { meetingMeta } from '@/lib/meeting-utils'
import { ArrowRight, CalendarDays, Check, ClipboardCheck, FileText, MessageCircle, Plus, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { HubData, Meeting } from '@/lib/types'
import { dateText, friendlyDay, isActiveMeeting } from '@/lib/meeting-utils'
import { LatestPublication } from './LatestPublication'
import { ProgramArtwork } from './HubArtwork'
import { needsReview, reportAvailable } from '@/lib/reports'
import MeetingSchedule from './MeetingSchedule'
import { meetingSchedule } from '@/lib/meeting-schedule'
import ProgramPhotoShelf from './ProgramPhotoShelf'
import {StaffAcademyContext} from './HomeContext'
import HubQuickStart from './HubQuickStart'

type HomeTask={icon:LucideIcon;count:number;title:string;detail:string;run:()=>void}
function TaskGroup({title,tasks,urgent=false}:{title:string;tasks:HomeTask[];urgent?:boolean}){
 const visible=tasks.filter(task=>task.count>0)
 if(!visible.length)return null
 return <section className={'hub-task-group '+(urgent?'is-urgent':'')} aria-label={title}>
  <h2>{title}</h2><div className="hub-task-list">{visible.map(({icon:Icon,count,title,detail,run})=><button type="button" key={title} onClick={run}>
    <span className="hub-task-icon"><Icon size={20} aria-hidden="true"/></span><span><b>{title}</b><small>{detail}</small></span><strong>{count}</strong><ArrowRight size={16} aria-hidden="true"/>
  </button>)}</div>
 </section>
}
export default function StaffHome({data,zone,onNavigate,onMeeting,onCreate,onReview,onStartHandoff}:{data:HubData;zone:string;onNavigate:(section:string,messageTab?:string)=>void;onMeeting:(meeting:Meeting)=>void;onCreate:()=>void;onStartHandoff:()=>void;onReview:(meeting:Meeting)=>void}) {
 const admin=data.user.role==='admin',en=uiLanguage()==='en'
 const upcoming=data.meetings.filter(isActiveMeeting).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))
 const unassigned=upcoming.filter(meeting=>!data.confirmedCounts[meeting.id])
 const received=(data.meetingHandoffs||[]).filter(item=>!item.meetingId).length
 const reassignment=unassigned.filter(meeting=>data.notifications.some(notice=>notice.meetingId===meeting.id&&notice.title==='Hace falta reasignar un Star'))
 const timeSensitive=unassigned.filter(meeting=>Date.parse(meeting.startsAt)-Date.now()<=48*60*60_000&&!reassignment.includes(meeting))
 // Urgent JDP are counted in their own group; don't show the same meeting as
 // an additional generic unfilled task below it.
 const remaining=unassigned.filter(meeting=>!reassignment.includes(meeting)&&!timeSensitive.includes(meeting))
 const waiting=remaining.filter(meeting=>data.registrations.some(registration=>registration.meetingId===meeting.id&&registration.status==='pending'))
 const waitingIds=new Set(waiting.map(meeting=>meeting.id))
 const unfilled=remaining.length-waiting.length
 const pending=data.registrations.filter(registration=>registration.status==='pending'&&waitingIds.has(registration.meetingId)).length
 const questions=data.questions.filter(question=>!question.reply).length
 const results=data.meetings.filter(meeting=>{
  if(meeting.status==='cancelled'||!reportAvailable(meeting))return false
  const reports=data.reports.filter(report=>report.meetingId===meeting.id)
  if(!admin)return !reports.some(report=>report.userId===data.user.id)
  const review=data.reportReviews.find(item=>item.meetingId===meeting.id)
  return !reports.length||!reports.some(report=>report.role==='host')||(!!data.confirmedCounts[meeting.id]&&!reports.some(report=>report.role==='star'))||(needsReview(reports)&&!reports.every(report=>review?.reportIds?.includes(report.id)))
 })
 const urgent:HomeTask[]=admin?[
  {icon:Users,count:reassignment.length,title:uiText("Participaciones por reasignar"),detail:uiText("Revisar reemplazos"),run:()=>onReview(reassignment[0])},
  {icon:CalendarDays,count:timeSensitive.length,title:uiText("JDP próximas sin Star confirmado"),detail:uiText("En las próximas 48 horas"),run:()=>onReview(timeSensitive[0])},
 ]:[]
 const regular:HomeTask[]=admin?[
  {icon:CalendarDays,count:received,title:uiText("JDP enviadas por anfitriones"),detail:uiText('Revisar y publicar'),run:()=>onNavigate('Reuniones')},
  {icon:Users,count:pending,title:urgent.some(task=>task.count>0)?(en?'Applications in other JDPs':'Solicitudes en otras JDP'):uiText("Solicitudes pendientes"),detail:waiting.length===1?uiText('En una reunión'):uiPhrase('En {0} reuniones',[waiting.length]),run:()=>waiting[0]?onReview(waiting[0]):onNavigate('Solicitudes')},
  {icon:CalendarDays,count:unfilled,title:uiText("JDP sin Star ni solicitudes"),detail:uiText('Revisar la agenda'),run:()=>onNavigate('Reuniones')},
  {icon:MessageCircle,count:questions,title:uiText("Consultas de Stars sin responder"),detail:uiText('Ver conversaciones'),run:()=>onNavigate('Mensajes','Preguntas')},
  {icon:ClipboardCheck,count:results.length,title:uiText("Resultados por revisar"),detail:uiText('Ver seguimiento'),run:()=>onNavigate('Seguimiento')},
 ]:[
  {icon:CalendarDays,count:received,title:en?'JDPs awaiting publication':'JDP por publicar',detail:en?'Check submitted meetings':'Consultar entregas',run:()=>onNavigate('Reuniones')},
  {icon:Users,count:upcoming.filter(meeting=>data.confirmedCounts[meeting.id]).length,title:uiText("Participaciones confirmadas"),detail:uiText('Ver participantes'),run:()=>onNavigate('Participante')},
  {icon:FileText,count:upcoming.filter(meeting=>data.confirmedCounts[meeting.id]&&!meeting.hostNote?.trim()).length,title:en?'No instructions added':'Sin indicaciones registradas',detail:en?'Review meeting details':'Revisar detalles de JDP',run:()=>{const meeting=upcoming.find(item=>data.confirmedCounts[item.id]&&!item.hostNote?.trim());meeting?onMeeting(meeting):onNavigate('Reuniones')}},
  {icon:MessageCircle,count:questions,title:uiText("Consultas de Stars sin responder"),detail:uiText('Ver conversaciones'),run:()=>onNavigate('Mensajes','Preguntas')},
  {icon:ClipboardCheck,count:results.length,title:uiText("Resultados pendientes"),detail:uiText('Registrar resultados'),run:()=>onNavigate('Resultados')},
 ]
 const next=upcoming[0]
 const assigned=next&&data.registrations.find(registration=>registration.meetingId===next.id&&registration.status==='confirmed')
 const profile=data.assignedStars.find(item=>item.userId===assigned?.userId)
 const nextCard=next?<section className="staff-next-card" aria-label={uiText("Próxima reunión")}><ProgramArtwork program={next.program} photoKey={next.id} className="staff-next-photo"/><div className="staff-next-copy"><span className="section-label">{uiText("Próxima reunión")}</span><span className="program-tag">{meetingMeta(next)}</span><h2>{next.title.replace(/^JDP · /,'')}</h2>{admin&&<p>{next.host?uiText("Anfitrión:")+" "+next.host:uiText("Anfitrión sin asignar")}</p>}<MeetingSchedule meeting={next} zone={zone}/><div className="staff-next-status">{assigned?<Check size={17} aria-hidden="true"/>:<Users size={17} aria-hidden="true"/>}<span>{profile?.name||uiText("Sin participante confirmado")}</span></div>
  {!admin&&assigned&&<p className="host-instruction-status">{next.hostNote?.trim()?(en?'Instructions added':'Indicaciones registradas'):(en?'Check or add instructions for your confirmed Star.':'Revisa o agrega indicaciones para tu Star confirmado.')}</p>}
  <div className="staff-next-actions"><button className="secondary-button" onClick={()=>onMeeting(next)}>{uiText("Ver reunión")} <ArrowRight size={17}/></button>{admin&&!assigned&&<button className="text-link" onClick={()=>onReview(next)}>{uiText("Revisar solicitudes")} <ArrowRight size={16}/></button>}{!admin&&assigned&&<button className="text-link" onClick={()=>onNavigate('Participante')}>{en?'View confirmed Star':'Ver Star confirmado'} <ArrowRight size={16}/></button>}</div></div></section>:
  <div className="home-agenda-calm"><CalendarDays size={19} aria-hidden="true"/><span>{uiText("No hay reuniones próximas")}</span><button className="text-link" onClick={()=>onNavigate('Reuniones')}>{uiText("Ver agenda")}<ArrowRight size={16} aria-hidden="true"/></button></div>
 return <section className="staff-home staff-home-focused staff-review-home">
  <div className="page-heading"><div><h1>{uiText("Hola,") + " "}{data.user.name.split(' ')[0]}.</h1><p>{admin?uiText("Resumen del equipo"):uiText("Tus reuniones y pendientes")}</p></div>{admin?<button className="primary" onClick={onCreate}><Plus size={18}/>{" " + uiText("Nueva reunión")}</button>:<button className="primary" onClick={onStartHandoff}><CalendarDays size={18}/>{" " + uiText("Enviar una JDP")}</button>}</div>
  <nav className="staff-overview" aria-label={en?'Upcoming schedule':'Resumen de agenda'}>
   <button type="button" onClick={()=>onNavigate('Reuniones')}><CalendarDays size={18}/><span>{en?'Upcoming JDPs':'Próximas JDP'}</span><b>{upcoming.length}</b></button>
   <button type="button" onClick={()=>onNavigate(admin?'Solicitudes':'Participante')}><Users size={18}/><span>{en?'With a confirmed Star':'Con Star confirmado'}</span><b>{upcoming.length-unassigned.length}</b></button>
   <button type="button" onClick={()=>onNavigate(admin?'Seguimiento':'Resultados')}><ClipboardCheck size={18}/><span>{en?'Reports to check':'Informes pendientes'}</span><b>{results.length}</b></button>
  </nav>
  {!admin&&nextCard}
  <TaskGroup urgent title={en?'Needs attention':'Necesita atención'} tasks={urgent}/>
  <TaskGroup title={admin?(en?'Coordination tasks':'Pendientes de coordinación'):(en?'Your next steps':'Tus próximos pasos')} tasks={regular}/>
  {!urgent.some(task=>task.count>0)&&!regular.some(task=>task.count>0)&&<p className="hub-clear-tasks"><Check size={18} aria-hidden="true"/>{uiText("No tienes tareas pendientes.")}</p>}
  {admin&&<StaffAcademyContext data={data} zone={zone} onNavigate={onNavigate}/>}
  {admin&&nextCard}
  <HubQuickStart data={data} onNavigate={onNavigate}/>
  {upcoming.length>1&&<section className="staff-agenda"><div className="section-heading"><h2>{uiText("Después en la agenda")}</h2><button className="text-link" onClick={()=>onNavigate('Reuniones')}>{uiText("Ver todas")} <ArrowRight size={16}/></button></div>{upcoming.slice(1,5).map(meeting=>{
   const slot=meetingSchedule(meeting,zone)
   const registration=data.registrations.find(item=>item.meetingId===meeting.id&&item.status==='confirmed')
   const star=data.assignedStars.find(item=>item.userId===registration?.userId)
   return <button className="staff-agenda-row" key={meeting.id} onClick={()=>onMeeting(meeting)}><span className="agenda-date"><b>{dateText(meeting.startsAt,zone,{day:'2-digit'})}</b><small>{dateText(meeting.startsAt,zone,{month:'short'})}</small></span><span className="agenda-main"><span className="program-tag">{meetingMeta(meeting)}</span><b>{meeting.title.replace(/^JDP · /,'')}</b><small>{friendlyDay(meeting.startsAt,zone)} · {slot.startTime}{slot.endAt&&<>–{slot.endTime}</>}{slot.crossesDay&&<>{" " + uiText("· Termina el") + " "}{dateText(slot.endAt,zone,{day:'numeric',month:'short'})}</>}</small></span><span className="agenda-assignment"><b>{star?.name||uiText("Sin participante")}</b></span><ArrowRight size={18}/></button>
  })}</section>}
  <LatestPublication data={data} onOpen={()=>onNavigate('Publicaciones')}/>
  <details className="staff-photo-reference"><summary>{uiText("Fotos de referencia")}</summary><ProgramPhotoShelf/></details>
 </section>
}
