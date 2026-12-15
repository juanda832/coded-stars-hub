'use client'
import {workspaceFetch} from '@/lib/workspace-fetch'
import './workspace-style'
import './audiovisual.css'
import './community.css'
import './home-excellence.css'
import './international.css'
import LanguagePicker from './components/LanguagePicker'
import { systemMessage, uiPhrase, uiText, uiLanguage } from '@/lib/ui-language'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import {useClerk,useUser} from '@clerk/nextjs'
import {personalAccessEnabled} from '@/lib/auth-mode'
import PersonalAccess from './components/PersonalAccess'
import QuickFind from './components/QuickFind'
import HubMenu from './components/HubMenu'
import HubQuickStart from './components/HubQuickStart'
import AccountRoleSwitch from './components/AccountRoleSwitch'
import {useHubLanguage} from './components/useHubLanguage'
import {useHubSnapshot} from './components/useHubSnapshot'
import {ConnectionNotice,HubLoadFailure,HubLoading} from './components/HubConnection'
import { Award, Compass, GraduationCap, ArrowRight, Bell, BookOpen, CalendarDays, Check, ClipboardCheck, Globe2, LayoutDashboard, LogOut, Menu, MessageCircle, HelpCircle, BarChart3, Users, UserRound, Megaphone, X } from 'lucide-react'
import type { Meeting } from '@/lib/types'
import { isActiveMeeting } from '@/lib/meeting-utils'
import { zoneChoices } from '@/lib/time-zones'
import { readRoute, routeHash, isHubHashRoute } from '@/lib/navigation'
import { StarHome, FriendlyMeetingCard, BookingDialog } from './components/StarExperience'

import Dialog from './components/Dialog'
import Brand from './components/Brand'
import StaffHome from './components/StaffHome'
import StaffMeetingCard from './components/StaffMeetingCard'


import HubTutorial from './components/HubTutorial'
import type { AssistantAction, AssistantDraft } from '@/lib/assistant-types'

function SectionLoading() {
 return <div className="section-loading" role="status">{uiText('Cargando sección…')}</div>
}

const AccessScreen = dynamic(() => import('./components/AccessScreen'), { loading: HubLoading })
const BetaReview = dynamic(() => import('./components/BetaReview'), { loading: SectionLoading })
const ReviewBanner = dynamic(() => import('./components/BetaReview').then(m=>m.ReviewBanner), { loading: SectionLoading })
const Publications = dynamic(() => import('./components/Publications'), { loading: SectionLoading })
const MeetingDetails = dynamic(() => import('./components/MeetingDetails'), { loading: SectionLoading })
const MeetingWorkspace = dynamic(() => import('./components/MeetingWorkspace'), { loading: SectionLoading })
const MeetingEditor = dynamic(() => import('./components/MeetingEditor'), { loading: SectionLoading })
const Messages = dynamic(() => import('./components/Messages'), { loading: SectionLoading })
const ApplicationManager = dynamic(() => import('./components/ApplicationManager'), { loading: SectionLoading })
const AssignedStars = dynamic(() => import('./components/AssignedStars'), { loading: SectionLoading })
const MeetingExplorer = dynamic(() => import('./components/MeetingExplorer'), { loading: SectionLoading })
const MeetingHandoffs = dynamic(() => import('./components/MeetingHandoffs'), { loading: SectionLoading })
const MyApplications = dynamic(() => import('./components/MyApplications'), { loading: SectionLoading })
const ReportDialog = dynamic(() => import('./components/ReportDialog'), { loading: SectionLoading })
const ReportInbox = dynamic(() => import('./components/ReportInbox'), { loading: SectionLoading })
const PreparationGuide = dynamic(() => import('./components/PreparationGuide'), { loading: SectionLoading })
const AccountSpace = dynamic(() => import('./components/AccountSpace'), { loading: SectionLoading })
const CalendarImport = dynamic(() => import('./components/CalendarImport'), { loading: SectionLoading })
const CoordinationResults = dynamic(() => import('./components/CoordinationResults'), { loading: SectionLoading })
const HubInsights = dynamic(() => import('./components/InstitutionalStatistics'), { loading: SectionLoading })
const AccountManager = dynamic(() => import('./components/AccountManager'), { loading: SectionLoading })
const HubAssistant = dynamic(() => import('./components/HubAssistant'), { loading: SectionLoading })
const Academy = dynamic(() => import('./components/Academy'), { loading: SectionLoading })
const OpportunityCenter = dynamic(() => import('./components/OpportunityCenter'), { loading: SectionLoading })
const Portfolio = dynamic(() => import('./components/Portfolio'), { loading: SectionLoading })
const DemoCredentials = dynamic(() => import('./components/DemoCredentials'), { loading: SectionLoading })

type NavItem = {label:string;icon:typeof LayoutDashboard;badge?:number}
export default function Home(){return personalAccessEnabled()?<PersonalHome/>:<HubHome/>}
function PersonalHome(){
 const {isLoaded,isSignedIn,user}=useUser(),{signOut}=useClerk()
 if(!isLoaded)return <HubLoading/>
 if(!isSignedIn||!user)return <PersonalEntry/>
 return <HubHome key={user.id} signOut={()=>signOut({redirectUrl:'/'})}/>
}
function PersonalEntry(){
 useEffect(()=>{
  void import('@/lib/push-client').then(module=>module.detachPushDevice(false)).catch(()=>{})
  const destination=window.location.hash
  if(isHubHashRoute(destination)){try{sessionStorage.setItem('coded-auth-destination',destination)}catch{}}
  window.location.replace('/sign-in')
 },[])
 return <HubLoading/>
}
function HubHome({signOut}:{signOut?:()=>Promise<unknown>}) {
 const snapshot=useHubSnapshot()
 return <HubScreen key={snapshot.data?'workspace':'entry'} snapshot={snapshot} signOut={signOut}/>
}
function HubScreen({snapshot,signOut}:{snapshot:ReturnType<typeof useHubSnapshot>;signOut?:()=>Promise<unknown>}) {
 const {data,phase,issue,refreshing,refresh,reset}=snapshot
 const languageStatus=useHubLanguage()
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[toast,setToast]=useState(''),[importing,setImporting]=useState(false)
 const [startHandoff,setStartHandoff]=useState(false)
 const [messagesMeetingId,setMessagesMeetingId]=useState('')
 const [resultsMeetingId,setResultsMeetingId]=useState('')
 const [preparationProgram,setPreparationProgram]=useState<string|undefined>(undefined)
 const [preparationMeetingId,setPreparationMeetingId]=useState<string|undefined>(undefined)
 const [assistantDraft,setAssistantDraft]=useState<AssistantDraft|null>(null)
 const [deviceZone,setDeviceZone]=useState('America/La_Paz'),[zoneChoice,setZoneChoice]=useState('auto')
 const zone=zoneChoice==='auto'?deviceZone:zoneChoice
 const [section,setSection]=useState('Inicio'),[mobile,setMobile]=useState(false),[academyView,setAcademyView]=useState('')
 const [selectedId,setSelectedId]=useState<string|null>(null),[reportFor,setReportFor]=useState<Meeting|null>(null),[editor,setEditor]=useState<Meeting|'new'|null>(null),[booked,setBooked]=useState<Meeting|null>(null),[reviewMeetingId,setReviewMeetingId]=useState(''),[messagesTab,setMessagesTab]=useState(''),[applicationsTab,setApplicationsTab]=useState('Todas')
 useEffect(()=>{
  function detectZone(){try{const detected=Intl.DateTimeFormat().resolvedOptions().timeZone;if(detected)setDeviceZone(detected)}catch{}}
  detectZone()
  try{const saved=localStorage.getItem('coded-zone');if(saved&&zoneChoices.some(([value])=>value===saved))setZoneChoice(saved)}catch{}
  document.addEventListener('visibilitychange',detectZone)
  return()=>document.removeEventListener('visibilitychange',detectZone)
 },[])
 useEffect(()=>{
  if(!data?.user.id||languageStatus!=='ready'||!('serviceWorker' in navigator)||!('PushManager' in window))return
  const reviewer=Boolean(data.user.reviewer)
  const workers=navigator.serviceWorker
  let current=true
  function syncPush(){
   if(!workers.controller)return
   void import('@/lib/push-client').then(module=>current?module.syncPushDevice(document.documentElement.lang==='en'?'en':'es',reviewer,()=>current):undefined).catch(()=>{})
  }
  syncPush()
  workers.addEventListener('controllerchange',syncPush)
  return()=>{current=false;workers.removeEventListener('controllerchange',syncPush)}
 },[data?.user.id,data?.user.role,data?.user.reviewer?.id,languageStatus])
 function changeZone(value:string){setZoneChoice(value);try{localStorage.setItem('coded-zone',value)}catch{}}
 useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(timer)},[toast])
 useEffect(()=>{if(languageStatus!=='ready')return;document.title=`${uiText(section==='Asistente'?'Ayuda':section)} · CODED Stars Hub`},[section,data?.user.id,languageStatus])
 useEffect(()=>{if(!data?.user.id)return;const role=data.user.role;function syncRoute(){let destination=window.location.hash;try{const remembered=sessionStorage.getItem('coded-auth-destination');sessionStorage.removeItem('coded-auth-destination');if(!destination&&remembered)destination=remembered}catch{}const restored=readRoute(destination,role);const route=data?.user.reviewer&&restored.section==='Cuentas'?{section:'Inicio',view:''}:restored;setSection(route.section);setAcademyView(route.section==='Academia'?route.view:'');setMessagesTab(route.section==='Mensajes'?route.view:'');setApplicationsTab(route.section==='Mis solicitudes'?(route.view||'Todas'):'Todas');setMobile(false);const caseId=data?.user.reviewer?new URLSearchParams(window.location.search).get('caso'):null;const demo=data?.meetings.find(item=>item.id===caseId);setReviewMeetingId(route.section==='Solicitudes'?demo?.id||'':'');setResultsMeetingId(route.section==='Seguimiento'?demo?.id||'':'');setSelectedId(route.section==='Reuniones'?demo?.id||null:null);setReportFor(null);setEditor(null);setBooked(null);setImporting(false);setAssistantDraft(null);setPreparationProgram(route.section==='Preparación'?demo?.program:undefined);setPreparationMeetingId(route.section==='Preparación'?demo?.id:undefined);setError('');window.history.replaceState(null,'',routeHash(route.section,route.view));window.scrollTo({top:0,behavior:'instant'})}syncRoute();window.addEventListener('hashchange',syncRoute);return()=>window.removeEventListener('hashchange',syncRoute)},[data?.user.id,data?.user.role,data?.user.reviewer?.id])
 function navigate(next:string,view=''){if(data){const destination=readRoute(routeHash(next,view),data.user.role);next=data.user.reviewer&&destination.section==='Cuentas'?'Inicio':destination.section;view=destination.view}setStartHandoff(false);if(next==='Seguimiento')setResultsMeetingId('');if(next!=='Mensajes')setMessagesMeetingId('');if(next==='Mensajes')setMessagesTab(view);if(next==='Mis solicitudes')setApplicationsTab(view||'Todas');if(next==='Academia')setAcademyView(view);const hash=routeHash(next,view);if(window.location.hash!==hash)window.history.pushState(null,'',hash);setSection(next);setMobile(false);setError('');window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>document.getElementById('main-content')?.focus({preventScroll:true}))}
 async function login(email:string,password:string){setBusy(true);setError('');try{const response=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const result=await response.json();if(!response.ok)throw new Error(result.error);await refresh()}catch(e){setError(systemMessage((e as Error).message))}finally{setBusy(false)}}
 async function logout(){try{await import('@/lib/push-client').then(module=>module.detachPushDevice(!data?.user.reviewer)).catch(()=>{});if(data?.user.reviewer)await workspaceFetch('/api/review-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'exit'})});reset();if(signOut){await signOut();return}const response=await fetch('/api/auth',{method:'DELETE'});if(!response.ok)throw new Error(uiText("No pudimos cerrar la sesión. Intenta de nuevo."));setPreparationProgram(undefined);setPreparationMeetingId(undefined);setAssistantDraft(null);setSelectedId(null);setReportFor(null);setEditor(null);navigate('Inicio')}catch{setError(uiText("No pudimos cerrar la sesión. Intenta de nuevo."))}}
 async function action(body:Record<string,unknown>,message:string){if(!navigator.onLine){setError(uiText("Necesitas conexión para guardar. Tu borrador sigue aquí."));return false}if(issue){setError(uiText("Actualiza la información antes de guardar cambios. Tu borrador sigue aquí."));void refresh();return false}setBusy(true);setError('');try{const accountAction=typeof body.action==='string'&&body.action.startsWith('account_');const payload=accountAction?{...body,action:String(body.action).slice(8)}:body;const response=await workspaceFetch(accountAction?'/api/accounts':'/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const result=await response.json();if(!response.ok){if(response.status===409||(accountAction&&response.status===503))await refresh();if(response.status===401)reset();throw new Error(result.error)}await refresh();setToast(systemMessage(message));if(body.action==='report')setReportFor(null);return true}catch(e){setError(e instanceof TypeError||e instanceof SyntaxError?uiText("No pudimos confirmar el guardado. Revisa tu conexión y actualiza antes de volver a enviar."):systemMessage((e as Error).message));return false}finally{setBusy(false)}}
 function handleAssistantAction(item:AssistantAction){
  if(item.kind==='navigate'){navigate(item.section,item.view);return}
  if(item.kind==='meeting'){const meeting=data?.meetings.find(m=>m.id===item.meetingId);if(meeting)openMeeting(meeting);return}
  if(item.kind==='question'&&data?.user.role==='star'){setAssistantDraft({key:crypto.randomUUID(),kind:'question',text:item.text,meetingId:item.meetingId});navigate('Mensajes','Preguntas')}
  if(item.kind==='publication'&&data?.user.role==='admin'){setAssistantDraft({key:crypto.randomUUID(),kind:'publication',text:item.body,title:item.title});navigate('Publicaciones')}
 }
 function askAboutMeeting(meeting:Meeting){setSelectedId(null);setMessagesMeetingId(meeting.id);setAssistantDraft({key:crypto.randomUUID(),kind:'question',text:'',meetingId:meeting.id});navigate('Mensajes','Preguntas')}
 function prepareMeeting(meeting:Meeting){setPreparationProgram(meeting.program);setPreparationMeetingId(meeting.id);navigate('Preparación')}
 function openMeeting(meeting:Meeting){setError('');setSelectedId(meeting.id)}
 async function register(meeting:Meeting){if(await action({action:'request',meetingId:meeting.id},'Solicitud enviada. El equipo la revisará.')){setSelectedId(null);setBooked(meeting)}}
 function reviewMeeting(meeting:Meeting){setReviewMeetingId(meeting.id);setSelectedId(null);navigate('Solicitudes')}
 function reportMeeting(meeting:Meeting){setSelectedId(null);setError('');setReportFor(meeting)}
 if(languageStatus==='failed')return <main className="hub-load-failure"><Brand/><section>
  <h1>English couldn’t load</h1>
  <p>Check your connection and try again. You can switch to Spanish at any time.</p>
  <button className="primary" type="button" onClick={()=>window.location.reload()}>Try again</button>
 </section></main>
 if(languageStatus==='loading'||phase==='loading'&&!data)return <HubLoading/>
 if(phase==='changed')return <main className="hub-load-failure"><Brand/><section>
  <h1>{uiLanguage()==='en'?'Your account or tour changed':'Cambió tu cuenta o recorrido'}</h1>
  <p>{uiLanguage()==='en'?'This tab has been paused. Reopen the Hub to see your current workspace.':'Pausamos esta pestaña. Abre de nuevo el Hub para ver tu espacio actual.'}</p>
  <button type="button" className="primary" onClick={()=>{window.history.replaceState(null,'','/#/inicio');window.location.reload()}}>{uiLanguage()==='en'?'Reopen Hub':'Volver a abrir el Hub'}</button>
 </section></main>
 if(phase==='unavailable'&&!data)return <HubLoadFailure issue={issue} onRetry={()=>void refresh()} onLogout={()=>void logout()}/>
 if(!data)return personalAccessEnabled()?<PersonalAccess onRetry={()=>void refresh()}/>:<AccessScreen busy={busy} error={error} onLogin={login}/>
 const role=data.user.role,star=role==='star',admin=role==='admin',unread=data.notifications.filter(n=>!n.readAt).length
 const pending=data.registrations.filter(r=>r.status==='pending'&&data.meetings.some(m=>m.id===r.meetingId&&isActiveMeeting(m))).length
 const workspaceViewKey=[data.user.id,data.user.role,data.user.reviewer?.id??''].join(':')
 const showDemoRecords=(star||admin)&&(Boolean(data.user.reviewer)||!personalAccessEnabled())
 const nav:NavItem[]=[{label:'Inicio',icon:LayoutDashboard},{label:'Reuniones',icon:CalendarDays},...(star?[{label:'Mis solicitudes',icon:Check,badge:pending},{label:'Preparación',icon:BookOpen}]:admin?[{label:'Solicitudes',icon:Users,badge:pending},{label:'Seguimiento',icon:ClipboardCheck},{label:'Estadísticas',icon:BarChart3},...(!data.user.reviewer?[{label:'Cuentas',icon:UserRound}]:[])]:[{label:'Participante',icon:Users},{label:'Resultados',icon:ClipboardCheck}]),{label:'Mensajes',icon:MessageCircle,badge:unread},{label:'Publicaciones',icon:Megaphone},{label:'Oportunidades',icon:Compass},{label:'Academia',icon:GraduationCap},...(star?[{label:'Mi experiencia',icon:ClipboardCheck},{label:'Mi trayectoria',icon:Award}]:admin?[{label:'Revisar trayectoria',icon:Award}]:[]),...(showDemoRecords?[{label:'Constancias de demostración',icon:Award}]:[]),{label:'Mi cuenta',icon:UserRound},{label:'Revisión beta',icon:ClipboardCheck},{label:'Asistente',icon:HelpCircle}]
 const quickLabels=star?['Inicio','Reuniones','Mis solicitudes','Academia','Mensajes']:admin?['Inicio','Reuniones','Solicitudes','Seguimiento','Mensajes']:['Inicio','Reuniones','Participante','Resultados','Mensajes']
 const selected=data.meetings.find(m=>m.id===selectedId)
 function renderMeeting(meeting:Meeting){return star?<FriendlyMeetingCard key={meeting.id} meeting={meeting} registration={data!.registrations.find(r=>r.meetingId===meeting.id)} full={!!data!.confirmedCounts[meeting.id]} zone={zone} busy={busy} onDetails={openMeeting} onRegister={register} onQuestion={askAboutMeeting}/>:<StaffMeetingCard key={meeting.id} meeting={meeting} data={data!} zone={zone} onOpen={openMeeting}/>}
 return <div className="shell review-presentation" data-profile={role} data-area={section}><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById('main-content')?.focus()}}>{uiText("Ir al contenido")}</a><aside className="sidebar"><Brand/><HubMenu destinations={nav} role={role} section={section} reviewing={!!data.user.reviewer} demoRecords={showDemoRecords} onNavigate={navigate} label={uiText("Menú principal")}/><div className="side-bottom"><div className="side-user"><span className="avatar">{data.user.initials}</span><div><b>{data.user.name.replace(/ · Demo$/,'')}</b><small>{star?'Coded Star':admin?uiText("Administración"):uiText("Anfitrión")}</small></div><button className="icon-button" aria-label={uiText("Cerrar sesión")} title={uiText("Cerrar sesión")} onClick={logout}><LogOut size={17}/></button></div></div></aside><div className="main"><header className="topbar"><button className="menu-btn" onClick={()=>setMobile(true)} aria-label={uiText("Abrir menú")} aria-expanded={mobile}><Menu size={22}/></button><div className="header-brand"><Brand compact onClick={()=>navigate('Inicio')}/></div><span className="breadcrumb"><b>{uiText(section==='Asistente'?'Ayuda':section)}</b></span><div className="top-actions"><QuickFind key={data.user.id+data.user.role} destinations={nav} role={role} demoRecords={showDemoRecords} meetings={data.meetings} zone={zone} onNavigate={navigate} onMeeting={openMeeting}/><span className="demo-pill" title={data.workspace==='team'?uiText("Espacio compartido del equipo"):uiText("Versión de revisión con datos de ejemplo")}><span/> {data.workspace==='team'?uiText('Equipo CODED'):uiText("Vista previa")}</span><label className="zone-select"><Globe2 size={15}/><select value={zoneChoice} onChange={e=>changeZone(e.target.value)} aria-label={uiText("Zona horaria")}><option value="auto">{uiText("Automática ·") + " "}{zoneChoices.find(([value])=>value===deviceZone)?.[1]||deviceZone.split('/').at(-1)?.replaceAll('_',' ')}</option>{zoneChoices.map(([value,label])=><option key={value} value={value}>{uiText(label)}</option>)}</select></label><LanguagePicker/><button className="header-inbox" aria-label={uiPhrase("Ver mensajes{0}", [unread?', '+(unread===1?uiText('1 aviso sin leer'):uiPhrase('{0} avisos sin leer',[unread])):''])} onClick={()=>navigate('Mensajes','Novedades')}><Bell size={20}/>{unread>0&&<span>{unread}</span>}</button></div>{busy&&<div className="save-progress" role="progressbar" aria-label={uiText("Guardando cambios")}/>}</header><main key={workspaceViewKey} id="main-content" tabIndex={-1} aria-busy={busy} className={'content professional-content '+(star?'star-content':'')+(section==='Asistente'?' assistant-content':'')}>
 {data.user.reviewer&&<ReviewBanner data={data} action={action}/>}
 <AccountRoleSwitch key={data.user.id+data.user.role} user={data.user} disabled={busy}/>
 <ConnectionNotice issue={issue} refreshing={refreshing} onRetry={()=>void refresh()}/>
 {section==='Inicio'&&(star?<StarHome onQuestion={askAboutMeeting} onNavigate={navigate} data={data} zone={zone} busy={busy} onExplore={()=>navigate('Reuniones')} onDetails={openMeeting} onRegister={register} onMessages={tab=>navigate('Mensajes',tab)} onFeedback={()=>navigate('Mi experiencia')} onPrepareMeeting={prepareMeeting} onPreparation={program=>{setPreparationProgram(program);setPreparationMeetingId(undefined);navigate('Preparación')}} onApplications={tab=>navigate('Mis solicitudes',tab)} action={action}/>:<StaffHome onStartHandoff={()=>{navigate('Reuniones');setStartHandoff(true)}} onReview={reviewMeeting} data={data} zone={zone} onNavigate={navigate} onMeeting={openMeeting} onCreate={()=>setEditor('new')}/>)}
 {section==='Asistente'&&<><HubQuickStart data={data} onNavigate={navigate} always/><HubTutorial id="overview"/><HubAssistant key={data.user.id} data={data} zone={zone} onAction={handleAssistantAction}/></>}
 {section==='Academia'&&<Academy data={data} zone={zone} view={academyView} onView={view=>navigate('Academia',view)} onReview={()=>navigate('Revisión beta')}/>}
 {section==='Oportunidades'&&<OpportunityCenter data={data} zone={zone} onOpenMeeting={openMeeting}/>}
 {((section==='Mi trayectoria'&&star)||(section==='Revisar trayectoria'&&admin))&&<Portfolio role={role}/>}
 {section==='Constancias de demostración'&&showDemoRecords&&<DemoCredentials admin={admin}/>}
 {section==='Publicaciones'&&<Publications initialDraft={assistantDraft?.kind==='publication'?assistantDraft:undefined} onDraftDone={()=>setAssistantDraft(null)} data={data} busy={busy} error={error} action={action} onClearError={()=>setError('')}/>}
 {section==='Revisión beta'&&<BetaReview data={data} busy={busy} error={error} action={action}/>}
 {section==='Cuentas'&&admin&&!data.user.reviewer&&<AccountManager data={data} busy={busy} error={error} action={action} onClearError={()=>setError('')}/>}
 {section==='Mi cuenta'&&<><HubQuickStart data={data} onNavigate={navigate} always/><AccountSpace key={data.user.id} data={data} busy={busy} error={error} action={action} onNavigate={navigate}/></>}
 {section==='Reuniones'&&<>{!star&&!admin&&<HubTutorial id="host"/>}{!star&&<MeetingHandoffs initiallyEditing={startHandoff} data={data} busy={busy} error={error} action={action}/>}<MeetingExplorer onImport={()=>setImporting(true)} onCalendar={()=>navigate('Mi cuenta')} key={data.user.id} data={data} zone={zone} renderMeeting={renderMeeting} onCreate={()=>{setError('');setEditor('new')}}/></>}
 {section==='Mensajes'&&<Messages onClearError={()=>setError('')} initialMeetingId={messagesMeetingId} zone={zone} initialQuestion={assistantDraft?.kind==='question'?assistantDraft:undefined} onQuestionSent={meetingId=>{setMessagesMeetingId(meetingId);setAssistantDraft(null)}} key={data.user.id+(assistantDraft?.kind==='question'?assistantDraft.key:'')} initialTab={messagesTab} onViewChange={view=>navigate('Mensajes',view)} data={data} busy={busy} action={action} onDetails={openMeeting} onExplore={()=>navigate('Reuniones')} onPublications={()=>navigate('Publicaciones')}/>}
 {section==='Mis solicitudes'&&star&&<MyApplications key={applicationsTab} initialTab={applicationsTab} onViewChange={view=>navigate('Mis solicitudes',view)} data={data} zone={zone} onDetails={openMeeting} onPreparation={prepareMeeting} onQuestion={askAboutMeeting} onReport={reportMeeting} onExplore={()=>navigate('Reuniones')}/>}
 {section==='Preparación'&&star&&<><HubTutorial id="star"/><PreparationGuide key={data.user.id} data={data} zone={zone} initialProgram={preparationProgram} initialMeetingId={preparationMeetingId} onExplore={()=>navigate('Reuniones')} onMessages={()=>navigate('Mensajes','Preguntas')} onDetails={openMeeting} onQuestion={askAboutMeeting}/></>}
 {section==='Mi experiencia'&&star&&<ReportInbox data={data} zone={zone} onReport={reportMeeting}/>}
 {section==='Participante'&&role==='host'&&<><div className="page-heading"><div><h1>{uiText("Participantes")}</h1><p>{uiText("Stars confirmados para tus reuniones.")}</p></div></div><AssignedStars data={data} zone={zone} onMeeting={openMeeting}/></>}
 {section==='Solicitudes'&&admin&&<><div className="page-heading"><div><h1>{uiText("Solicitudes")}</h1><p>{uiText("Elige un participante por reunión.")}</p></div></div><HubTutorial id="coordination"/><ApplicationManager key={reviewMeetingId} initialMeetingId={reviewMeetingId} data={data} zone={zone} busy={busy} error={error} action={action}/></>}
 {section==='Resultados'&&role==='host'&&<ReportInbox data={data} zone={zone} onReport={reportMeeting}/>}
 {section==='Seguimiento'&&admin&&<CoordinationResults key={resultsMeetingId} meetingId={resultsMeetingId} data={data} zone={zone} busy={busy} error={error} action={action}/>}
 {section==='Estadísticas'&&admin&&<HubInsights data={data} onFollowUp={()=>navigate('Seguimiento')}/>}
 </main><footer className="hub-footer"><span>CODED Stars Hub</span><button className="footer-help" onClick={()=>navigate('Asistente')}>{uiText("Ayuda")}</button><a href="/photo-credits" target="_blank" rel="noopener noreferrer">{uiText("Créditos de imágenes")}</a><small>{data.workspace==='team'?uiText("Espacio de trabajo del equipo"):uiText("Versión de revisión · Datos de ejemplo")}</small></footer></div>
 <nav className="mobile-bottom-nav" aria-label={uiText("Navegación principal")}>{quickLabels.map(label=>{const item=nav.find(n=>n.label===label)!;const Icon=item.icon;return <button key={label} aria-current={section===label?'page':undefined} className={section===label?'active':''} onClick={()=>navigate(label)}><span className="nav-icon-wrap"><Icon size={21} aria-hidden="true"/>{label==='Mensajes'&&unread>0&&<b className="nav-unread">{unread}</b>}</span><span>{uiText(label==='Mis solicitudes'?'Solicitudes':label==='Participante'?'Mi Star':label)}</span></button>})}</nav>
 {mobile&&<Dialog title={uiText("Tu espacio")} onClose={()=>setMobile(false)} className="mobile-menu-dialog"><Brand/><HubMenu destinations={nav} role={role} section={section} reviewing={!!data.user.reviewer} demoRecords={showDemoRecords} onNavigate={navigate} label={uiText("Menú completo")}/><div className="mobile-menu-user"><span className="avatar">{data.user.initials}</span><span><b>{data.user.name.replace(/ · Demo$/,'')}</b><small>{star?'Coded Star':admin?uiText("Administración"):uiText("Anfitrión")}</small></span><button className="icon-button" aria-label={uiText("Cerrar sesión")} onClick={logout}><LogOut size={19}/></button></div></Dialog>}
 {selected&&(star?<MeetingDetails key={selected.id} meeting={selected} data={data} zone={zone} busy={busy} error={error} action={action} onClose={()=>{setSelectedId(null);setError('')}} onRegister={register} onFeedback={reportMeeting} onQuestion={askAboutMeeting}/>:<MeetingWorkspace onClearError={()=>setError('')} onQuestions={()=>{setSelectedId(null);setMessagesMeetingId(selected.id);navigate('Mensajes','Preguntas')}} key={selected.id} meeting={selected} data={data} zone={zone} busy={busy} error={error} action={action} onClose={()=>{setSelectedId(null);setError('')}} onEdit={()=>{setSelectedId(null);setEditor(selected)}} onReview={()=>reviewMeeting(selected)} onReport={()=>reportMeeting(selected)} onResults={()=>{setSelectedId(null);navigate(admin?'Seguimiento':'Resultados')}}/>)}
 {importing&&admin&&<CalendarImport teamWorkspace={data.workspace==='team'} key={data.user.id} hosts={data.hosts} reviewing={!!data.user.reviewer} onClose={()=>setImporting(false)} onMeeting={setSelectedId} onImported={async message=>{await refresh();setToast(systemMessage(message))}}/>}
 {booked&&<BookingDialog meeting={booked} zone={zone} onClose={()=>setBooked(null)} onDetails={()=>{setSelectedId(booked.id);setBooked(null)}}/>}
 {reportFor&&<ReportDialog key={reportFor.id} meeting={reportFor} data={data} busy={busy} error={error} action={action} onClose={()=>{setReportFor(null);setError('')}}/>}
 {editor&&<MeetingEditor onClearError={()=>setError('')} latestMeeting={editor==='new'?undefined:data.meetings.find(meeting=>meeting.id===editor.id)} userId={data.user.id} hosts={data.hosts} key={editor==='new'?'new':editor.id} meeting={editor==='new'?undefined:editor} zone={zone} busy={busy} error={error} action={action} onClose={()=>{setEditor(null);setError('')}}/>}
 {toast&&<div className="toast" role="status"><Check size={18}/>{toast}</div>}{error&&!selected&&!reportFor&&!editor&&section!=='Publicaciones'&&section!=='Mi cuenta'&&section!=='Cuentas'&&section!=='Revisión beta'&&<div className="error-toast" role="alert"><span>{error}</span><button aria-label={uiText("Cerrar aviso")} onClick={()=>setError('')}><X size={17}/></button></div>}
 </div>
}
