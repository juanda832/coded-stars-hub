'use client'
import { uiText } from '@/lib/ui-language'

import { useRef, useState } from 'react'
import { ArrowRight, CheckCheck, ChevronRight, Clock3, Copy, MessageCircle, Search, Send, X } from 'lucide-react'
import type { HubData, Meeting, MeetingQuestion } from '@/lib/types'
import { dateText, isActiveMeeting, languageText } from '@/lib/meeting-utils'
import { programName } from '@/lib/program-labels'
import { messageDraftKey, questionInbox, type QuestionFilter } from '@/lib/question-inbox'
import type { HubAction } from './StarExperience'
import DraftSuggestions from './DraftSuggestions'
import { ProgramArtwork } from './HubArtwork'
import useMessageDraft from './useMessageDraft'

function ReplyComposer({question,meeting,userId,zone,busy,action,autoOpen}:{question:MeetingQuestion;meeting?:Meeting;userId:string;zone:string;busy:boolean;action:HubAction;autoOpen:boolean}) {
  const draft=useMessageDraft(messageDraftKey(userId,'reply',question.id)),input=useRef<HTMLTextAreaElement>(null)
  const [copyStatus,setCopyStatus]=useState('')
  const suggestions=[{label:uiText("Ayuda para prepararse"),text:'Puedes preparar un recuerdo real: qué viviste, qué aprendiste y qué te llevas. No hace falta memorizar un discurso. Si tienes otra duda, puedes escribirnos aquí.'}]
  if(meeting&&isActiveMeeting(meeting))suggestions.unshift({label:uiText("Horario e idioma"),text:`La JDP está programada para el ${dateText(meeting.startsAt,zone,{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})} en ${zone.split('/').pop()?.replace(/_/g,' ')}${meeting.language?', en '+languageText(meeting.language):''}. Puedes revisar el horario actualizado en el Hub.`})
  if(meeting?.hostNote)suggestions.push({label:uiText("Indicaciones actuales"),text:meeting.hostNote})
  function useIdea(text:string){draft.update(text);requestAnimationFrame(()=>input.current?.focus())}
  if(question.reply)return draft.ready&&draft.text?<details className="retained-reply-draft"><summary>{uiText("Hay un borrador local conservado")}</summary><p>{uiText("La conversación ya tiene una respuesta. Puedes recuperar este texto guardado en tu navegador.")}</p><textarea aria-label={uiText("Mi borrador de respuesta conservado")} readOnly value={draft.text}/><div><button type="button" className="secondary-button" onClick={async()=>{try{await navigator.clipboard.writeText(draft.text);setCopyStatus('Borrador copiado.')}catch{setCopyStatus('Selecciona el texto para copiarlo.')}}}><Copy size={15}/>{" " + uiText("Copiar borrador")}</button><button type="button" className="text-link" onClick={draft.clear}>{uiText("Descartar este borrador")}</button></div><p role="status">{copyStatus}</p></details>:null
  return <details className="conversation-reply" open={autoOpen?true:undefined}><summary><MessageCircle size={17}/>{" " + uiText("Responder al Star") + " "}<ChevronRight size={16}/></summary><form onSubmit={async event=>{
    event.preventDefault()
    if(await action({action:'reply',questionId:question.id,reply:draft.text},'Respuesta enviada. El Star recibió un aviso.'))draft.clear()
  }}>
    <DraftSuggestions suggestions={suggestions} text={draft.text} disabled={!draft.ready||busy} onUse={useIdea}/>
    <label htmlFor={'reply-'+question.id}>{uiText("Tu respuesta")}</label>
    <textarea ref={input} id={'reply-'+question.id} required minLength={2} maxLength={500} placeholder={uiText("Responde con un mensaje breve y claro…")} value={draft.text} disabled={!draft.ready||busy} onChange={event=>draft.update(event.target.value)} aria-describedby={'reply-save-'+question.id}/>
    <div className="message-draft-meta"><span id={'reply-save-'+question.id} role="status">{draft.status}</span><span>{draft.text.length}/500</span></div>
    <div className="conversation-send-row"><p>{uiText("La respuesta la verán este Star, el anfitrión y coordinación. Revisa las ideas antes de enviarlas.")}</p><button className="primary" disabled={busy||!draft.ready||draft.text.trim().length<2}>{uiText("Enviar respuesta") + " "}<Send size={16}/></button></div>
  </form></details>
}

export default function QuestionInbox({data,zone,busy,action,onDetails,meetingId,onMeetingChange}:{data:HubData;zone:string;busy:boolean;action:HubAction;onDetails:(meeting:Meeting)=>void;meetingId:string;onMeetingChange:(meetingId:string)=>void}) {
  const star=data.user.role==='star'
  const [filter,setFilter]=useState<QuestionFilter>(star||meetingId?'Todas':'Pendientes'),[query,setQuery]=useState('')
  const {shown,counts}=questionInbox(data.questions,data.meetings,{meetingId,query,filter})
  const questionMeetingIds=new Set(data.questions.map(question=>question.meetingId))
  const options=data.meetings.filter(meeting=>questionMeetingIds.has(meeting.id)||meeting.id===meetingId).sort((a,b)=>Date.parse(b.startsAt)-Date.parse(a.startsAt))
  const byId=new Map(data.meetings.map(meeting=>[meeting.id,meeting]))
  const firstPending=shown.find(question=>!question.reply)?.id
  const emptyMeeting=!!meetingId&&!query.trim()&&!data.questions.some(question=>question.meetingId===meetingId)
  function clear(){setQuery('');onMeetingChange('');setFilter('Todas')}
  return <section className="question-inbox-refined" aria-label={uiText("Conversaciones sobre tus reuniones")}>
    <div className="conversation-toolbar"><label className="conversation-search"><Search size={18}/><input aria-label={uiText("Buscar preguntas y respuestas")} placeholder={uiText("Busca una duda, un programa o un anfitrión…")} value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button aria-label={uiText("Limpiar búsqueda de preguntas")} onClick={()=>setQuery('')}><X size={16}/></button>}</label><label className="conversation-meeting-filter"><span>{uiText("Reunión")}</span><select aria-label={uiText("Filtrar conversaciones por reunión")} value={meetingId} onChange={event=>onMeetingChange(event.target.value)}><option value="">{uiText("Todas las reuniones")}</option>{options.map(meeting=><option key={meeting.id} value={meeting.id}>{meeting.title.replace(/^JDP · /,'')}</option>)}</select></label></div>
    <div className="conversation-filter-row"><div className="conversation-status-filters" aria-label={uiText("Estado de las preguntas")}>{(['Todas','Pendientes','Resueltas'] as const).map(value=><button key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)}>{uiText(value)}<span>{counts[value]}</span></button>)}</div>{(query||meetingId)&&<button className="text-link" onClick={clear}>{uiText("Limpiar filtros") + " "}<X size={14}/></button>}</div>
    <div className="conversation-results"><span role="status">{shown.length} {shown.length===1?uiText("conversación"):uiText("conversaciones")}{filter==='Pendientes'?" " + uiText("por responder"):filter==='Resueltas'?(shown.length===1?" " + uiText("resuelta"):" " + uiText("resueltas")):''}</span><small><Clock3 size={13}/> {filter==='Resueltas'?uiText("Respuestas: las más recientes primero"):uiText("Pendientes: las más antiguas primero")}{" " + uiText("· Horario en") + " "}{zone.split('/').pop()?.replace(/_/g,' ')}</small></div>
    {shown.length?<div className="conversation-list">{shown.map(question=>{const meeting=byId.get(question.meetingId);return <article key={question.id} className={'conversation-card '+(question.reply?'is-answered':'is-waiting')}>
      <header className="conversation-card-heading">{meeting&&<ProgramArtwork program={meeting.program} photoKey={meeting.id} className="conversation-program-photo"/>}<div><span className="conversation-program-name">{programName(meeting?.program||'JDP')}</span><h2>{meeting?.title.replace(/^JDP · /,'')||uiText("Tu conversación")}</h2>{meeting&&<small>{dateText(meeting.startsAt,zone,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}{meeting.host&&<>{" " + uiText("· Con") + " "}{meeting.host}</>}</small>}</div><span className={'conversation-state '+(question.reply?'answered':'waiting')}>{question.reply?<CheckCheck size={14}/>:<Clock3 size={14}/>} {question.reply?uiText("Respondida"):star?uiText("Esperando al equipo"):uiText("Por responder")}</span></header>
      <div className="conversation-content"><div className="conversation-byline"><b>{star?uiText("Tu pregunta"):uiText("Pregunta de un Coded Star")}</b><time dateTime={question.createdAt}>{dateText(question.createdAt,zone,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div><p className="conversation-question">{question.text}</p>
        {question.reply?<section className="conversation-answer" aria-label={uiText("Respuesta del equipo")}><div><span><CheckCheck size={16}/>{question.replyAuthor||meeting?.host||uiText("El equipo")}{" " + uiText("respondió")}</span>{question.repliedAt&&<time dateTime={question.repliedAt}>{dateText(question.repliedAt,zone,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time>}</div><p>{question.reply}</p></section>:star?<p className="conversation-wait-note">{uiText("El equipo recibió tu pregunta. La respuesta aparecerá aquí y recibirás un aviso en Novedades.")}</p>:null}
        {!star&&<ReplyComposer question={question} meeting={meeting} userId={data.user.id} zone={zone} busy={busy} action={action} autoOpen={question.id===firstPending}/>}
        {meeting&&<button className="conversation-meeting-link" onClick={()=>onDetails(meeting)}>{uiText("Ver reunión e indicaciones") + " "}<ArrowRight size={16}/></button>}
      </div>
    </article>})}</div>:<div className="friendly-empty"><MessageCircle size={28}/><h2>{emptyMeeting?uiText("Aún no hay preguntas para esta reunión."):query||meetingId?uiText("No hay conversaciones con estos filtros."):filter==='Pendientes'?uiText("No hay preguntas pendientes."):filter==='Resueltas'?uiText("Las respuestas aparecerán aquí."):star?uiText("No hay preguntas todavía."):uiText("No hay conversaciones.")}</h2><p>{emptyMeeting?(star?uiText("Escribe arriba lo que necesitas saber. Aquí aparecerán tus preguntas y las respuestas del equipo."):uiText("Las preguntas de los estudiantes aparecerán aquí.")):query||meetingId?uiText("Cambia la reunión o las palabras para encontrar otras preguntas."):filter!=='Todas'?uiText("Puedes cambiar el filtro para ver las demás conversaciones."):star?uiText("Abre el formulario de arriba y escribe lo que necesitas saber."):uiText("Las preguntas de tus reuniones aparecerán aquí.")}</p>{!emptyMeeting&&(query||meetingId||filter!=='Todas')&&<button className="secondary-button" onClick={clear}>{uiText("Ver todas las preguntas")}</button>}</div>}
  </section>
}
