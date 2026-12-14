'use client'
import { uiLanguage, uiText } from '@/lib/ui-language'

import { useId, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, CalendarDays, Check, Images, MapPin } from 'lucide-react'
import type { Meeting } from '@/lib/types'
import { albumSize, destinationCover } from '@/lib/visual-covers'
import { dateText, friendlyDay, languageText } from '@/lib/meeting-utils'
import { programExperiences, type ExperienceProgram } from '@/lib/program-experiences'
import { ProgramArtwork } from './HubArtwork'
import MeetingSchedule from './MeetingSchedule'
import dynamic from 'next/dynamic'

const ProgramPhotoViewer = dynamic(()=>import('./ProgramPhotoViewer'))

const themes:Record<ExperienceProgram,string>={
 Orlando:'Parques, espacio y retos en equipo.',
 London:'Ciencia, proyectos y nuevas perspectivas.',
 Tokyo:'Tecnología, creatividad y otra cultura.',
}

export default function ProgramInvitation({opportunities,zone,onMeeting,onExplore,onPreparation}:{
 opportunities:Meeting[];zone:string;onMeeting:(meeting:Meeting)=>void;onExplore:()=>void;onPreparation:(program?:string)=>void;
}) {
 const first=opportunities[0]?.program
 const [program,setProgram]=useState<ExperienceProgram>(first==='London'||first==='Tokyo'?first:'Orlando')
 const [photoId,setPhotoId]=useState<string|null>(null)
 const en=uiLanguage()==='en'
 const id=useId(),photo=destinationCover(program,en),experience=programExperiences.find(item=>item.id===program)!
 const next=opportunities.find(meeting=>meeting.program===program)
 const firstMeeting=opportunities[0]
 if(firstMeeting&&!['Orlando','London','Tokyo'].includes(firstMeeting.program))return <section className="school-jdp-invitation"><div><span className="invitation-eyebrow">{uiText("PRÓXIMA JDP")}</span><h2>{firstMeeting.schoolName||firstMeeting.title}</h2>{firstMeeting.program&&<p>{firstMeeting.program}</p>}{firstMeeting.language&&<p>{uiText("Idioma requerido:") + " "}{languageText(firstMeeting.language)}</p>}<MeetingSchedule meeting={firstMeeting} zone={zone}/><button className="primary" onClick={()=>onMeeting(firstMeeting)}>{uiText("Ver JDP y solicitar participar") + " "}<ArrowRight size={17}/></button><small>{uiText("Coordinación revisa las solicitudes y confirma a un único participante.")}</small></div><ProgramArtwork program={firstMeeting.program}/></section>
 return <section className="program-invitation" aria-labelledby={id}>
  <div className="invitation-copy">
   <span className="invitation-eyebrow">{uiText("REUNIONES JDP")}</span>
   <h2 id={id}>{uiText("Comparte lo") + " "}<br/>{uiText("que viviste.")}</h2>
   <p>{uiText("Los lugares, los retos, tu grupo. Ayuda a otras familias a conocer el programa con tu experiencia.")}</p>
   <div className="invitation-next" aria-live="polite">
    <span className="invitation-next-icon"><CalendarDays size={19}/></span>
    <div><b>{next?uiText("Próxima JDP de") + " "+experience.label:uiText("Prepara tu historia de") + " "+experience.label}</b><span>{next?`${friendlyDay(next.startsAt,zone)} · ${dateText(next.startsAt,zone,{hour:'2-digit',minute:'2-digit'})}${next.language?' · '+languageText(next.language):''}`:uiText("Todavía no hay nuevas reuniones de este programa.")}</span></div>
   </div>
   <div className="invitation-actions"><button className="primary" onClick={()=>next?onMeeting(next):onPreparation(program)}>{next?uiText("Ver próxima JDP"):uiText("Preparar mi historia")}<ArrowRight size={18}/></button><button className="text-link" onClick={onExplore}>{uiText("Ver toda la agenda")}</button></div>
   <small>{next?uiText("Envía tu solicitud. El equipo revisa y confirma a un participante."):opportunities.length?uiText("Hay reuniones abiertas de otros programas en la agenda."):uiText("Puedes dejar lista tu historia mientras se abren próximas fechas.")}</small>
  </div>
  <div className="invitation-destination" id={id+'-destination'}>
   <Image key={photo.id} className="invitation-cover" src={photo.src} width={photo.width} height={photo.height} alt="" loading="eager" sizes="(max-width:700px) 100vw, (max-width:1200px) 50vw, 650px" style={{objectPosition:photo.focus||'50% 50%'}}/>
   <div className="invitation-photo-shade"/>
   <span className="invitation-place"><MapPin size={13}/>{uiText(photo.place)}</span>
   <button className="invitation-open-photos" onClick={()=>setPhotoId(photo.id)} aria-label={uiText("Ver fotos de") + " "+experience.label}><Images size={16}/>{albumSize(program)}{" " + uiText("fotos")}</button>
   <div className="invitation-photo-copy"><span>{uiText(experience.edition)}</span><h3>{experience.label}</h3><p>{uiText(themes[program])}</p></div>
  </div>
  <div className="invitation-program-picker" role="group" aria-label={uiText("Elige el programa de tu experiencia")}>
   {programExperiences.map(item=>{const cover=destinationCover(item.id,en);return <button key={item.id} aria-pressed={program===item.id} aria-controls={id+'-destination'} onClick={()=>{setProgram(item.id);setPhotoId(null)}}><Image src={cover.src} width={cover.width} height={cover.height} alt="" sizes="72px" style={cover.focus?{objectPosition:cover.focus}:undefined}/><span><b>{item.label}</b><small>{item.id==='Orlando'?uiText("Parques y espacio"):item.id==='London'?uiText("Ciencia y proyectos"):uiText("Tecnología y cultura")}</small></span><span className="invitation-choice-mark" aria-hidden="true">{program===item.id?<Check size={14}/>:<ArrowRight size={14}/>}</span></button>})}
  </div>
  {photoId&&<ProgramPhotoViewer program={program} photoId={photoId} onSelect={setPhotoId} onClose={()=>setPhotoId(null)}/>}
 </section>
}
