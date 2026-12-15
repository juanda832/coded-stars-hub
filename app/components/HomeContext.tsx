'use client'
import {visualChoice} from '@/lib/visual-preferences'
import NearView from './NearView'
import Image from 'next/image'

import {workspaceFetch} from '@/lib/workspace-fetch'
import {useCallback,useEffect,useState} from 'react'
import {ArrowRight,BookOpen,CalendarDays,Check,ChevronDown,Compass,FolderKanban,RefreshCw,SlidersHorizontal} from 'lucide-react'
import {uiLanguage} from '@/lib/ui-language'
import {dateText} from '@/lib/meeting-utils'
import {homeInterests,matchesHomeInterests,rankHomeItems,type HomeInterest,type HomeContext,type HomeItem,type AcademyTasks} from '@/lib/home-context'
import {preferenceScope} from '@/lib/home-preferences'
import type {HubData} from '@/lib/types'
import useHomePreference from './useHomePreference'

const kindVisuals={
 workshop:{es:'Taller',en:'Workshop',view:'Talleres',icon:CalendarDays},
 project:{es:'Proyecto',en:'Project',view:'Proyectos',icon:FolderKanban},
 opportunity:{es:'Oportunidad',en:'Opportunity',view:'',icon:Compass},
 resource:{es:'Recurso',en:'Resource',view:'Recursos',icon:BookOpen},
}
const interestLabels:Record<HomeInterest,[string,string]>={
 technology:['Tecnología','Technology'],steam:['Ciencia y STEAM','Science and STEAM'],leadership:['Liderazgo','Leadership'],
 entrepreneurship:['Emprendimiento','Entrepreneurship'],international:['Experiencias internacionales','International experiences'],communication:['Comunicación','Communication'],
}
const relationLabels={
 confirmed:['Tienes una plaza confirmada','Your place is confirmed'],
 pending:['En revisión','Under review'],
 joined:['Proyecto en el que participas','Your project'],
 available:['Para explorar','Explore'],
}
type Navigate=(section:string,view?:string)=>void
type ContextState={status:'loading'|'ready'|'error';data:HomeContext|null}
function useHomeContext(data:HubData){
 const scope=preferenceScope(data.user,data.workspace)
 const [state,setState]=useState<ContextState>({status:'loading',data:null})
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  let mounted=true
  setState({status:'loading',data:null})
  workspaceFetch('/api/home-context',{cache:'no-store',signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error('unavailable')
   const result=await response.json() as HomeContext
   if(result.role!==data.user.role)throw new Error('scope changed')
   if(mounted)setState({status:'ready',data:result})
  }).catch(()=>{if(mounted&&!controller.signal.aborted)setState({status:'error',data:null})})
  return()=>{mounted=false;controller.abort()}
 },[scope,retry,data.user.role])
 return {state,refresh:useCallback(()=>setRetry(revision=>revision+1),[])}
}
function simpleDate(date:string){
 return new Intl.DateTimeFormat(uiLanguage()==='en'?'en-US':'es',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))
}
function DiscoveryCard({item,interests,onNavigate,zone}:{item:HomeItem;interests:HomeInterest[];onNavigate:Navigate;zone:string}){
 const en=uiLanguage()==='en',visual=kindVisuals[item.kind],Icon=visual.icon
 const title=en&&item.englishTitle?item.englishTitle:item.title
 const date=item.startsAt?dateText(item.startsAt,zone,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):
 item.dueDate?(en?'Until ':'Hasta ')+simpleDate(item.dueDate):''
 return <article className={'hub-discovery-card '+(item.relation!=='available'?'is-commitment':'')}>
  <span className="hub-discovery-type"><Icon aria-hidden="true" size={18}/>{en?visual.en:visual.es}</span>
  <h3>{title}</h3>
  <p>{relationLabels[item.relation][en?1:0]}{date&&<span> · {date}</span>}</p>
  {item.relation==='available'&&matchesHomeInterests(item,interests)&&<small className="hub-match"><Check size={13} aria-hidden="true"/>{en?'Matches an interest you chose':'Coincide con un interés elegido'}</small>}
  <button type="button" className="text-link" onClick={()=>onNavigate(item.kind==='opportunity'?'Oportunidades':'Academia',visual.view)}>
   {en?({workshop:'View workshops',project:'View projects',opportunity:'View opportunities',resource:'Open library'})[item.kind]:({workshop:'Ver talleres',project:'Ver proyectos',opportunity:'Ver oportunidades',resource:'Abrir biblioteca'})[item.kind]}<ArrowRight size={16} aria-hidden="true"/>
  </button>
 </article>
}
export function StarHomeContext({data,zone,onNavigate,active,highlight=false}:{active?:string;data:HubData;zone:string;onNavigate:Navigate;highlight?:boolean}){
 const en=uiLanguage()==='en'
 const {prefs,ready,update}=useHomePreference(data)
 const {state,refresh}=useHomeContext(data)
 const items=state.data?.role==='star'?rankHomeItems(state.data.items,prefs.interests):[]
 const choice=visualChoice(data.profile?.programs??[],active,prefs.interests,items)
 const reason={
   activity:en?'Your workshop or project comes first.':'Tu taller o proyecto aparece primero.',
   interest:en?'Based on the interests you selected.':'Según los intereses que elegiste.',
   profile:en?'Destination from your profile.':'Destino elegido en tu perfil.',
   meeting:en?'From the program of your upcoming JDP.':'Programa de tu próxima JDP.',
   discover:en?'Explore the learning collection.':'Explora los recursos de la comunidad.',
 }[choice.reason]
 return <section className={'hub-home-context '+(highlight?'hub-home-context-feature':'')} aria-labelledby="home-context-title">
  {(highlight||choice.reason==='activity'||choice.reason==='interest')&&<div className="personal-scene">
    <NearView id="learning-visual"><Image src={'/photos/visual/'+choice.scene+'.webp'} alt="" fill loading="lazy" sizes="(max-width:900px) 94vw, 1000px"/></NearView>
    <a href={'/photo-credits#'+choice.scene} target="_blank" rel="noopener noreferrer">{reason}</a>
  </div>}
  <header className="hub-home-context-header"><div><span className="hub-section-kicker">{en?'YOUR DEVELOPMENT':'TU DESARROLLO'}</span><h2 id="home-context-title">{en?'Keep exploring':'Sigue explorando'}</h2>
   <p>{en?'Your commitments, workshops, projects and learning resources in one place.':'Tus compromisos, talleres, proyectos y recursos para aprender en un solo lugar.'}</p></div>
   <button type="button" className="secondary-button" onClick={()=>onNavigate('Academia')}><BookOpen size={17} aria-hidden="true"/>{en?'Academy':'Academia'}<ArrowRight size={16} aria-hidden="true"/></button>
  </header>
  {state.status==='loading'?<p className="hub-context-status" role="status">{en?'Checking your learning space…':'Consultando tu espacio de aprendizaje…'}</p>:
   state.status==='error'?<div className="hub-context-status"><p role="status">{en?'We could not check these modules right now. You can still open them.':'No pudimos consultar estos módulos. Puedes abrirlos directamente.'}</p><button type="button" className="text-link" onClick={refresh}><RefreshCw size={15} aria-hidden="true"/>{en?'Retry':'Reintentar'}</button></div>:
   items.length?<div className="hub-discovery-grid">{items.map(item=><DiscoveryCard item={item} interests={prefs.interests} key={item.key} zone={zone} onNavigate={onNavigate}/>)}</div>:
   <p className="hub-context-status">{en?'No recommendations are available right now. Explore the Academy and opportunities when you like.':'No hay recomendaciones disponibles en este momento. Puedes explorar Academia y Oportunidades cuando quieras.'}</p>}
  <div className="hub-interest-panel">
   <details><summary><SlidersHorizontal size={17} aria-hidden="true"/><b>{en?'Personalize your interests':'Personalizar mis intereses'}</b><span>{prefs.interests.length?prefs.interests.length+' '+(en?'selected':'elegidos'):en?'Optional':'Opcional'}</span><ChevronDown size={16} aria-hidden="true"/></summary>
    <p>{en?'Your choices stay in this browser. Your first topic sets the photo. Your current projects and workshops take priority.':'Tus elecciones se guardan en este navegador. El primer tema define la foto. Tus proyectos y talleres tienen prioridad.'}</p>
    {ready&&<div className="hub-interest-choices" role="group" aria-label={en?'Choose your interests':'Elige tus intereses'}>
     {homeInterests.map(interest=><button className="secondary-button" type="button" key={interest} aria-pressed={prefs.interests.includes(interest)} onClick={()=>update({interests:prefs.interests.includes(interest)?prefs.interests.filter(i=>i!==interest):[...prefs.interests,interest]})}>{prefs.interests.includes(interest)&&<Check size={15} aria-hidden="true"/>}{interestLabels[interest][en?1:0]}</button>)}
     {prefs.interests.length>0&&<button type="button" className="text-link" onClick={()=>update({interests:[]})}>{en?'Clear interests':'Borrar intereses'}</button>}
    </div>}
   </details>
  </div>
 </section>
}
export function StaffAcademyContext({data,zone,onNavigate}:{data:HubData;zone:string;onNavigate:Navigate}){
 const en=uiLanguage()==='en'
 const {state,refresh}=useHomeContext(data)
 const tasks=state.data?.role==='admin'?state.data.tasks:null
 if(!tasks){
  if(state.status==='error')return <div className="hub-context-status" role="status">{en?'Could not check the Academy.':'No pudimos consultar Academia.'}{' '}<button className="text-link" type="button" onClick={refresh}>{en?'Retry':'Reintentar'}</button></div>
  return null
 }
 const actions:{count:number;label:string;view:string}[]=[
  {count:tasks.workshopRequests,label:en?'Workshop applications':'Solicitudes de talleres',view:'Talleres'},
  {count:tasks.attendancePending,label:en?'Attendance records pending':'Asistencias pendientes',view:'Talleres'},
  {count:tasks.projectRequests,label:en?'Project requests':'Solicitudes de proyectos',view:'Proyectos'},
  {count:tasks.deliveriesPending,label:en?'Deliverables to review':'Entregas por revisar',view:'Proyectos'},
 ].filter(item=>item.count>0)
 if(!actions.length&&!tasks.nextWorkshop)return null
 return <section className="staff-academy-context" aria-labelledby="staff-academy-title">
  <div className="section-heading"><h2 id="staff-academy-title">{en?'Academy to coordinate':'Academia por coordinar'}</h2><button type="button" className="text-link" onClick={()=>onNavigate('Academia')}>{en?'Open Academy':'Abrir Academia'}<ArrowRight size={16} aria-hidden="true"/></button></div>
  <div className="staff-academy-list">{actions.map((item)=><button type="button" key={item.label} onClick={()=>onNavigate('Academia',item.view)}><strong>{item.count}</strong><span>{item.label}</span><ArrowRight size={17} aria-hidden="true"/></button>)}
  {tasks.nextWorkshop&&<button type="button" onClick={()=>onNavigate('Academia','Talleres')}><CalendarDays size={21} aria-hidden="true"/><span><b>{en?'Next workshop':'Próximo taller'} · {en&&tasks.nextWorkshop.englishTitle?tasks.nextWorkshop.englishTitle:tasks.nextWorkshop.title}</b><small>{dateText(tasks.nextWorkshop.startsAt,zone,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})} · {tasks.upcomingWorkshops} {en?'upcoming':'por realizar'}</small></span><ArrowRight size={17} aria-hidden="true"/></button>}</div>
 </section>
}
