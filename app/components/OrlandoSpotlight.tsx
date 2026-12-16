'use client'
import JourneyCover from './JourneyCover'
import { uiLanguage,uiText } from '@/lib/ui-language'

import { useId, useState } from 'react'
import { ArrowRight, Check, Lightbulb,MapPinned } from 'lucide-react'
import type { VideoPublication } from '@/lib/audiovisual'
import VideoExperiences from './VideoExperiences'
import type { Meeting } from '@/lib/types'
import { isActiveMeeting } from '@/lib/meeting-utils'
import { orlandoStoryTopics } from '@/lib/orlando'
import { experienceFor, programExperiences, type ExperienceProgram } from '@/lib/program-experiences'
import DeferredAlbum from './DeferredAlbum'

export default function ExperienceSpotlight({meetings,videos,onMeeting,onExplore,onPreparation,initialProgram,onAtlas}:{onAtlas:(id:ExperienceProgram)=>void;initialProgram?:ExperienceProgram;meetings:Meeting[];videos:VideoPublication[];onMeeting:(meeting:Meeting)=>void;onExplore:()=>void;onPreparation:(program?:string)=>void}) {
  const [program,setProgram]=useState<ExperienceProgram>(initialProgram??'Orlando'),[topicIndex,setTopicIndex]=useState(0)
  const id=useId(),experience=experienceFor(program)
  const clips=videos.filter(post=>post.status==='published'&&post.video.program===program)
  const next=meetings.filter(meeting=>meeting.program===program&&isActiveMeeting(meeting)).sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt))[0]
  return <section className="experience-spotlight" aria-labelledby={id}>
    <div className="section-heading"><div><h2 id={id}>{uiText("Revive tu experiencia")}</h2></div><button type="button" className="text-link atlas-open" aria-haspopup="dialog" onClick={()=>onAtlas(program)}><MapPinned aria-hidden size={17}/>{uiLanguage()==='en'?'Open map':'Ver mapa'}</button></div>
    <div className="experience-programs" aria-label={uiText("Explorar experiencias por programa")}>{programExperiences.map(item=><button key={item.id} aria-pressed={program===item.id} aria-controls={id+'-content'} onClick={()=>{setProgram(item.id);setTopicIndex(0)}}>{uiText(item.label)}{program===item.id&&<Check size={14}/>}</button>)}</div>
    <div id={id+'-content'}>
      <JourneyCover key={'scene-'+program} program={program} videos={clips}/>
      <VideoExperiences key={program} videos={clips}/>
      <DeferredAlbum program={program}/>
    </div>
    <div className={'experience-content experience-editorial-copy experience-'+program.toLowerCase()}>
      <div className="experience-copy"><span className="eyebrow">{uiText(experience.edition)}</span><h3>{uiText(experience.headline)}</h3><p>{uiText(experience.description)}</p><div className="experience-themes" aria-label={uiText("Ideas de") + " "+experience.label}>{experience.themes.map((theme,index)=><button key={theme} aria-pressed={topicIndex===index} aria-controls={id+'-prompt'} onClick={()=>setTopicIndex(index)}>{uiText(theme)}</button>)}</div><p className="experience-prompt" id={id+'-prompt'} aria-live="polite"><Lightbulb size={18}/>{uiText(experience.prompts[topicIndex])}</p><button className="primary" onClick={()=>onPreparation(program)}>{uiText("Empezar mi historia") + " "}<ArrowRight size={16}/></button></div>
    </div>
    <VideoExperiences heading="De la comunidad" videos={videos.filter(post=>post.status==='published'&&!post.video.program).slice(0,3)}/>
    <div className="experience-footnote"><p>{uiText(experience.reminder)}</p><button className="text-link" onClick={()=>next?onMeeting(next):onExplore()}>{next?uiText("Ver JDP de") + " "+experience.label:uiText("Explorar reuniones")} <ArrowRight size={15}/></button></div>

  </section>
}

export function OrlandoMeetingIdeas() {
  return <details className="detail-section orlando-meeting-ideas"><summary>{uiText("Parques + NASA: ideas para tu testimonio")}</summary><p>{uiText("Elige un recuerdo de Orlando que represente lo que viviste.")}</p><ul>{orlandoStoryTopics.map(topic=><li key={topic.id}><b>{topic.label}</b><span>{topic.prompt}</span></li>)}</ul><p className="quiet-copy">{uiText("Cuenta solo tu propia experiencia. El anfitrión aclara las visitas y actividades de cada edición.")}</p></details>
}
