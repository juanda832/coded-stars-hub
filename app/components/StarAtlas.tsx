'use client'

import {useState} from 'react'
import Image from 'next/image'
import {ArrowRight, ArrowUpRight, BookOpen, Camera, Compass, FolderKanban, Mic, Users} from 'lucide-react'
import {type ExperienceProgram,programExperiences} from '@/lib/program-experiences'
import {stops,point,milestones} from '@/lib/star-atlas'
import {uiLanguage} from '@/lib/ui-language'
import Dialog from './Dialog'
import './StarAtlas.css'

type Props={
 initial?:ExperienceProgram
 close:()=>void
 prepare:(id:ExperienceProgram)=>void
 navigate:(section:string,view?:string)=>void
}
export default function StarAtlas({initial,close,prepare,navigate}:Props){
 const [id,setId]=useState<ExperienceProgram>(initial??'Orlando')
 const n=uiLanguage()==='en'?1:0
 const t=(es:string,en:string)=>n?en:es
 const selected=stops[id]
 function open(section:string,view?:string){close();navigate(section,view)}
 return <Dialog className="star-atlas" title={t('Después del viaje','After the trip')} onClose={close}>
  <p className="atlas-sub">{t('Elige un destino y encuentra una idea para compartir con las familias.','Pick a destination and find an idea to share with families.')}</p>
  <div className="atlas-pair">
   <div className="atlas-globe" role="group" aria-label={t('Destinos de referencia','Reference destinations')}>
    <div className="atlas-chart">
     {programExperiences.map(({id:key})=><button type="button" key={key} data-stop={key} onClick={()=>setId(key)} style={point(key)} aria-pressed={key===id} aria-controls="atlas-inspiration">
      <span>{stops[key].city[n]}</span>
     </button>)}
    </div>
    <small><Compass aria-hidden size={16}/> {t('Mapa de destinos · Natural Earth','Destination map · Natural Earth')}</small>
   </div>
   <div id="atlas-inspiration" aria-live="polite" aria-atomic="true" className="atlas-inspiration">
    <Image key={id} src={'/photos/visual/'+selected.photo+'.webp'} fill sizes="(max-width:700px) 90vw, 440px" alt=""/>
    <small>{selected.city[n]} · {t('Foto de referencia','Reference photo')}</small>
    <h3>{selected.focus[n]}</h3>
    <p>{selected.prompt[n]}</p>
    <a href={selected.source} rel="noopener noreferrer" target="_blank">{t('Ver programa en CODED','Program on CODED')}<ArrowUpRight aria-hidden size={15}/></a>
   </div>
  </div>
  <nav className="atlas-steps" aria-label={t('Tu siguiente paso','Your next step')}>
   <button onClick={()=>{close();prepare(id)}}><Mic aria-hidden/><span>{t('Preparar mi historia','Prepare my story')}</span><ArrowRight aria-hidden/></button>
   <button onClick={()=>open('Academia','Proyectos')}><FolderKanban aria-hidden/><span>{t('Explorar proyectos','Explore projects')}</span><ArrowRight aria-hidden/></button>
   <button onClick={()=>open('Mi trayectoria')}><BookOpen aria-hidden/><span>{t('Mi trayectoria','My journey')}</span><ArrowRight aria-hidden/></button>
  </nav>
  <details className="atlas-story">
   <summary>{t('Cómo nació la idea del Hub','Where the idea for the Hub came from')}</summary>
   <ol>{milestones.map(x=><li key={x.year}><b>{x.year} · {x.label[n]}</b><p>{x.summary[n]}</p><a href={x.source} target="_blank" rel="noopener noreferrer">{t('Leer la publicación de CODED','Read the CODED article')} <ArrowUpRight size={15} aria-hidden/></a></li>)}
    <li><b>{t('La propuesta de un Coded Star','A Coded Star’s proposal')}</b><p>{t('El Hub nació de una pregunta de un Star al volver del programa. ¿Cómo seguir aportando? Aquí puedes preparar un relato para una Jornada de Padres, explorar un proyecto o guardar lo que aprendiste.','A Star came back from the program with a question. How can I keep contributing? Here you can prepare a story for a family meeting, explore a project or record what you learned.')}</p></li>
   </ol>
   <div><button onClick={()=>open('Academia','Generaciones')}><Users aria-hidden size={17}/>{t('Generaciones','Cohorts')}</button><button onClick={()=>open('Oportunidades')}><Camera aria-hidden size={17}/>{t('Oportunidades','Opportunities')}</button></div>
  </details>
 </Dialog>
}
