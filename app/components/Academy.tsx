'use client'
import {SectionPhoto} from './StarPhotography'

import { BookOpen, CalendarDays, ArrowUpRight, UsersRound, ClipboardList, GraduationCap, FolderKanban, ChevronLeft } from 'lucide-react'
import Image from 'next/image'
import dynamic from 'next/dynamic'
import type { HubData } from '@/lib/types'
import { personalAccessEnabled } from '@/lib/auth-mode'
import { uiLanguage } from '@/lib/ui-language'
import ShareHub from './ShareHub'
import './academy.css'

const ModuleLoading=()=> <p className="academy-load" role="status">{uiLanguage()==='en'?'Loading section…':'Cargando sección…'}</p>
const Activities=dynamic(()=>import('./Activities'),{loading:ModuleLoading})
const Resources=dynamic(()=>import('./Resources'),{loading:ModuleLoading})
const Generations=dynamic(()=>import('./Generations'),{loading:ModuleLoading})
const Projects=dynamic(()=>import('./Projects'),{loading:ModuleLoading})
const Surveys=dynamic(()=>import('./Surveys'),{loading:ModuleLoading})
const Mentoring=dynamic(()=>import('./Mentoring'),{loading:ModuleLoading})

const pictures:Partial<Record<string,string>>={Talleres:'printing',Recursos:'rust',Proyectos:'robot',Generaciones:'makerspace',Encuestas:'prototype',Mentorías:'workshop'}
const entries=[
  {key:'Talleres',en:'Workshops',icon:CalendarDays,desc:'Actividades, fechas e inscripciones.',english:'Activities, schedules and registrations.'},
  {key:'Recursos',en:'Resources',icon:BookOpen,desc:'Aprende con materiales seleccionados.',english:'Learn with selected educational resources.'},
  {key:'Proyectos',en:'Projects',icon:FolderKanban,desc:'Colabora y lleva tu equipo a un objetivo común.',english:'Work together towards a shared goal.'},
  {key:'Generaciones',en:'Generations',icon:UsersRound,desc:'Tu generación y experiencia en el programa.',english:'Your generation and program experience.'},
  {key:'Encuestas',en:'Surveys',icon:ClipboardList,desc:'Comparte tus necesidades y opiniones.',english:'Share your needs and feedback.'},
  {key:'Mentorías',en:'Mentoring',icon:GraduationCap,desc:'Solo demostración · mentorías supervisadas.',english:'Demo only · supervised mentorship.'},
] as const
export default function Academy({data,zone,view,onView,onReview}:{data:HubData;zone:string;view:string;onView:(view:string)=>void;onReview:()=>void}) {
  const en=uiLanguage()==='en'
  const demos=Boolean(data.user.reviewer)||!personalAccessEnabled()
  const star=data.user.role==='star'
  const admin=data.user.role==='admin'
  const host=data.user.role==='host'
  const allowed=entries.filter(entry=>!host||['Recursos','Encuestas'].includes(entry.key))
  const destination=allowed.find(entry=>entry.key===view)
  const activeView=destination?.key
  const title=en?'Academy':'Academia'
  const description=admin?(en?'Manage workshops, projects, resources and student feedback.':'Gestiona talleres, proyectos, recursos y retroalimentación.'):host?(en?'Educational resources and community feedback.':'Recursos educativos y encuestas de la comunidad.'):(en?'Build a prototype, learn to code or find a project to join.':'Diseña un prototipo, aprende a programar o busca un proyecto para sumarte.')
  return <div className="academy-shell">
    {destination ? <div className="academy-back">
      <button className="secondary-button" onClick={()=>onView('')}><ChevronLeft size={17} aria-hidden="true"/>{en?'Academy':'Academia'}</button>
      </div>:<header className={star?'academy-hero academy-illustrated':'academy-hero'}>
        <div><span className="academy-eyebrow"><GraduationCap size={18} aria-hidden="true"/> CODED Stars</span><h1>{title}</h1><p>{description}</p></div>
        {star ? <SectionPhoto scene="laser" focus="50% 57%" wide/> : <div className="academy-hero-image"><Image src="/photos/tokyo-akihabara-v1.jpg" alt="" fill sizes="(max-width:760px) 1px, 460px"/><a className="academy-credit" href="/photo-credits">{en?'Reference photo':'Foto de referencia'}</a></div>}
      </header>}
    {!destination&&<>
      <div className="academy-module-grid">{allowed.filter(entry=>entry.key!=='Mentorías'||(demos&&!host)||admin).map(({key,en:english,desc,english:englishDesc,icon:Icon})=><button key={key} className="academy-module" onClick={()=>key==='Mentorías'&&!demos?onReview():onView(key)}>
        {star&&pictures[key]&&<span className="academy-preview">
          <Image src={'/photos/visual/'+pictures[key]+'.webp'} fill sizes="(max-width:760px) 44vw, 346px" alt="" loading="lazy"/>
        </span>}
        <span className="academy-module-icon"><Icon size={22} aria-hidden="true"/></span><strong>{en?english:key}</strong>
        <span>{admin?({Talleres:en?'Publish and manage registrations.':'Publica y gestiona inscripciones.',Recursos:en?'Review and organize the library.':'Revisa y organiza la biblioteca.',Proyectos:en?'Supervise teams and deliverables.':'Supervisa equipos y entregables.',Generaciones:en?'Manage cohorts and membership.':'Gestiona generaciones y membresías.',Encuestas:en?'Publish surveys and review results.':'Publica y consulta resultados.','Mentorías':en?englishDesc:desc}[key]):en?englishDesc:desc}</span><ArrowUpRight className="academy-module-arrow" size={18} aria-hidden="true"/>
      </button>)}</div>
      {admin&&<ShareHub/>}
    </>}
    {activeView==='Talleres'&&<Activities data={data} zone={zone}/>}
    {activeView==='Recursos'&&<Resources data={data}/>}
    {activeView==='Generaciones'&&<Generations data={data}/>}
    {activeView==='Proyectos'&&<Projects data={data}/>}
    {activeView==='Encuestas'&&<Surveys role={data.user.role}/>}
    {activeView==='Mentorías'&&(demos?<Mentoring role={data.user.role}/>:<section className="academy-share">
      <h2>{en?'Supervised mentoring walkthrough':'Demostración de mentorías supervisadas'}</h2>
      <p>{en?'Available from a fictional review profile.':'Disponible desde un perfil ficticio de revisión.'}</p>
      {admin&&<button className="primary" onClick={onReview}>{en?'Open beta review':'Abrir Revisión beta'}</button>}
    </section>)}
  </div>
}
