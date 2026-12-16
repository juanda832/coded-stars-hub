'use client'
import Image from 'next/image'
import {projectPhotos} from '@/lib/star-atlas'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'
import {useContext,useEffect,useRef,useState,type FormEvent} from 'react'
import {ArrowRight,CalendarDays,ClipboardList,ExternalLink,FolderKanban,Plus,Users} from 'lucide-react'
import type {HubData} from '@/lib/types'
import {matchesAcademySearch} from '@/lib/academy-ui'
import {
 projectCategories,projectStatuses,workStatuses,canExpressInterest,allowedProjectStatuses,orderedProjects,
 type ProjectView,type CollaborativeProject,type ProjectTask,type ProjectMilestone,type ProjectResource,
} from '@/lib/projects'
import {LanguageContext} from './LanguagePicker'
import Dialog from './Dialog'
import './academy-modules.css'
import './Projects.css'
type T=(es:string,en:string)=>string
type Person={id:string;name:string;isStar:boolean;isStaff:boolean}
type Change=(action:string,fields?:Record<string,unknown>)=>void
const labels:Record<string,[string,string]>={
 ai:['Inteligencia artificial','Artificial intelligence'],computerScience:['Computer Science','Computer science'],robotics:['Robótica','Robotics'],engineering:['Ingeniería','Engineering'],sustainability:['Sostenibilidad','Sustainability'],research:['Investigación','Research'],entrepreneurship:['Emprendimiento','Entrepreneurship'],web:['Desarrollo web','Web development'],education:['Innovación educativa','Educational innovation'],steam:['Competencias STEAM','STEAM competitions'],
 draft:['Borrador','Draft'],open:['Recibe solicitudes','Open to interest'],active:['En curso','In progress'],completed:['Completado','Completed'],cancelled:['Cancelado','Cancelled'],archived:['Archivado','Archived'],
 pending:['Pendiente','Pending'],accepted:['Aceptado','Accepted'],declined:['No seleccionado','Not selected'],withdrawn:['Retirado','Withdrawn'],todo:['Pendiente','To do'],doing:['En curso','In progress'],done:['Completado','Done'],submitted:['Entregado','Submitted'],reviewed:['Revisado','Reviewed'],
}
function label(value:string,t:T){return labels[value]?t(...labels[value]):value}
function show(value:string,english:string,lang:string){return lang==='en'?english||value:value}
function reason(error:string,t:T){
 const codes:Record<string,[string,string]>={
  invalid:['Revisa los campos obligatorios.','Check the required fields.'],
  invalidDate:['Verifica las fechas: deben ser válidas y estar dentro del proyecto.','Check that the dates are valid and within the project.'],
  invalidOwner:['Elige un responsable autorizado.','Choose an authorized coordinator or host.'],
  stale:['El proyecto cambió. Actualiza antes de editar nuevamente.','The project changed. Refresh before editing again.'],
  invalidLink:['Utiliza un enlace HTTPS válido.','Use a valid HTTPS link.'],
  privateText:['No incluyas correos, teléfonos ni enlaces en los textos compartidos.','Do not include emails, phone numbers or links in shared text.'],
  notOpen:['Esta acción no está disponible en el estado actual del proyecto.','This action is not available in the current project status.'],
  alreadyJoined:['Ya formas parte de este proyecto.','You are already a member of this project.'],
  inactiveMember:['La cuenta del estudiante no está habilitada.','The student account is not enabled.'],
  reviewNeeded:['Revisa el recurso antes de compartirlo.','Review the resource before sharing it.'],
  reviewed:['La entrega fue revisada y ya no puede modificarse.','The submission has been reviewed and cannot be changed.'],
  limit:['Se alcanzó el límite de elementos de este proyecto.','The limit for items in this project has been reached.'],
  forbidden:['No tienes permiso para realizar esta acción.','You do not have permission to perform this action.'],
 }
 return codes[error]?t(...codes[error]):t('No se pudo guardar o cargar. Intenta nuevamente.','Could not load or save. Please try again.')
}
const fmt=(day:string,english:boolean)=>day?new Intl.DateTimeFormat(english?'en-US':'es',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z')):'—'
const options=(values:readonly string[],t:T)=>values.map(value=><option key={value} value={value}>{label(value,t)}</option>)
function fields(event:FormEvent<HTMLFormElement>){event.preventDefault();return Object.fromEntries(new FormData(event.currentTarget))}
function ProjectEditor({item,people,userId,t,busy,error,onRefresh,onClose,onSave}:{item?:CollaborativeProject;people:Person[];userId:string;t:T;busy:boolean;error:string;onRefresh:()=>void;onClose:()=>void;onSave:(p:Record<string,unknown>)=>void}){
 return <Dialog title={item?t('Editar proyecto','Edit project'):t('Nuevo proyecto','New project')} onClose={onClose} className="academy-editor">
  <form className="academy-form" onSubmit={e=>onSave({...fields(e),action:'save',projectId:item?.id,version:item?.version})}>
   <p>{t('Publica solo proyectos autorizados por coordinación. Usa los campos compartidos para el tema, sin nombres de estudiantes ni contactos.','Only publish projects authorized by coordination. Use shared fields for the topic, without student names or contact information.')}</p>
   <div className="academy-fields">
    <label>{t('Nombre del proyecto','Project name')}<input required name="title" maxLength={140} defaultValue={item?.title}/></label>
    <label>{t('Objetivo','Objective')}<textarea name="objective" maxLength={500} defaultValue={item?.objective}/></label>
    <label>{t('Descripción','Description')}<textarea name="description" maxLength={1400} defaultValue={item?.description}/></label>
    <label>{t('Categoría','Category')}<select name="category" defaultValue={item?.category??'steam'}>{options(projectCategories,t)}</select></label>
    <label>{t('Responsable autorizado','Authorized supervisor')}<select name="ownerId" required defaultValue={item?.ownerId??userId}>{people.filter(x=>x.isStaff).map(person=><option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
    <label>{t('Habilidades necesarias','Required skills')}<textarea name="skills" maxLength={400} defaultValue={item?.skills}/></label>
    <label>{t('Fecha de inicio','Start date')}<input type="date" name="startDate" defaultValue={item?.startDate}/></label>
    <label>{t('Fecha límite','Deadline')}<input type="date" name="dueDate" defaultValue={item?.dueDate}/></label>
    <label>{t('Estado','Status')}<select name="status" defaultValue={item?.status??'draft'}>{options(allowedProjectStatuses(item?.status),t)}</select></label>
   </div>
   <details className="academy-form-details"><summary>{t('Traducciones opcionales','Optional translations')}</summary><div className="academy-fields">
    <label>{t('Nombre en inglés (opcional)','English name (optional)')}<input name="englishTitle" maxLength={140} defaultValue={item?.englishTitle}/></label>
    <label>{t('Objetivo en inglés (opcional)','English objective (optional)')}<textarea name="englishObjective" maxLength={500} defaultValue={item?.englishObjective}/></label>
    <label>{t('Descripción en inglés (opcional)','English description (optional)')}<textarea name="englishDescription" maxLength={1400} defaultValue={item?.englishDescription}/></label>
    <label>{t('Habilidades en inglés (opcional)','Skills in English (optional)')}<textarea name="englishSkills" maxLength={400} defaultValue={item?.englishSkills}/></label>
   </div></details>
   {error&&<p role="alert" className="academy-error">{reason(error,t)}{error==='stale'&&<> <button type="button" className="text-link" onClick={onRefresh}>{t('Actualizar proyectos','Refresh projects')}</button></>}</p>}
   <div className="academy-actions"><button type="submit" className="primary" disabled={busy}>{t('Guardar proyecto','Save project')}</button><button className="secondary-button" type="button" onClick={onClose} disabled={busy}>{t('Cancelar','Cancel')}</button></div>
  </form>
 </Dialog>
}
function MilestoneEditor({project,item,t,busy,change}:{project:CollaborativeProject;item?:ProjectMilestone;t:T;busy:boolean;change:Change}){
 return <form className="academy-form project-inline-form" onSubmit={e=>change('saveMilestone',{...fields(e),itemId:item?.id})}>
  <div className="academy-fields">
   <label>{t('Nombre del hito','Milestone name')}<input name="title" required maxLength={140} defaultValue={item?.title}/></label>
   <label>{t('Fecha límite','Deadline')}<input name="dueDate" type="date" required min={project.startDate||undefined} max={project.dueDate||undefined} defaultValue={item?.dueDate}/></label>
   <label>{t('Estado','Status')}<select name="status" defaultValue={item?.status??'todo'}>{options(workStatuses,t)}</select></label>
  </div><button type="submit" className="secondary-button" disabled={busy}>{item?t('Actualizar hito','Update milestone'):t('Agregar hito','Add milestone')}</button>
 </form>
}
function TaskEditor({project,item,people,t,busy,change}:{project:CollaborativeProject;item?:ProjectTask;people:Person[];t:T;busy:boolean;change:Change}){
 return <form className="academy-form project-inline-form" onSubmit={e=>change('saveTask',{...fields(e),itemId:item?.id})}>
  <div className="academy-fields">
   <label>{t('Nombre de tarea','Task name')}<input name="title" required maxLength={140} defaultValue={item?.title}/></label>
   <label>{t('Fecha límite','Deadline')}<input name="dueDate" type="date" required min={project.startDate||undefined} max={project.dueDate||undefined} defaultValue={item?.dueDate}/></label>
   <label>{t('Descripción','Description')}<textarea name="description" maxLength={700} defaultValue={item?.description}/></label>
   <label>{t('Responsable de la tarea','Task assignee')}<select name="memberId" defaultValue={item?.memberId??''}><option value="">{t('Sin asignar','Unassigned')}</option>{project.members.map(member=><option key={member.memberId} value={member.memberId}>{people.find(person=>person.id===member.memberId)?.name??t('Miembro','Member')}</option>)}</select></label>
   <label>{t('Hito relacionado','Related milestone')}<select name="milestoneId" defaultValue={item?.milestoneId??''}><option value="">{t('Sin hito','No milestone')}</option>{project.milestones.map(milestone=><option key={milestone.id} value={milestone.id}>{milestone.title}</option>)}</select></label>
   <label>{t('Estado','Status')}<select name="status" defaultValue={item?.status??'todo'}>{options(workStatuses,t)}</select></label>
  </div><button className="secondary-button" type="submit" disabled={busy}>{item?t('Actualizar tarea','Update task'):t('Agregar tarea','Add task')}</button>
 </form>
}
function ResourceEditor({item,t,busy,change}:{item?:ProjectResource;t:T;busy:boolean;change:Change}){
 return <form className="academy-form project-inline-form" onSubmit={e=>{const input=fields(e);change('saveResource',{...input,confirmed:input.confirmed==='on',itemId:item?.id})}}>
  <div className="academy-fields">
   <label>{t('Nombre del recurso','Resource name')}<input required name="title" maxLength={140} defaultValue={item?.title}/></label>
   <label>{t('Enlace HTTPS','HTTPS link')}<input required name="link" type="url" maxLength={1200} defaultValue={item?.link}/></label>
  </div>
  <label className="academy-check"><input name="confirmed" type="checkbox" required/>{t('Revisé el enlace, es adecuado para estudiantes y no expone contactos privados.','I reviewed the link, it is suitable for students and does not expose private contact information.')}</label>
  <button type="submit" className="secondary-button" disabled={busy}>{item?t('Actualizar recurso','Update resource'):t('Agregar recurso','Add resource')}</button>
 </form>
}
function ProjectAdmin({project,people,t,busy,change,tab}:{project:CollaborativeProject;people:Person[];t:T;busy:boolean;change:Change;tab:string}){
 const editable=['draft','open','active'].includes(project.status),teamEditable=canExpressInterest(project.status)
 const name=(id:string)=>people.find(person=>person.id===id)?.name??t('Cuenta no disponible','Account unavailable')
 if(tab==='team')return <div className="project-section">
  <h3>{t('Responsable','Supervisor')}: {name(project.ownerId)}</h3>
  <h3>{t('Solicitudes','Interest requests')} ({project.interests.filter(x=>x.status==='pending').length})</h3>
  {project.interests.length===0&&<p>{t('Nadie ha solicitado participar todavía.','No one has expressed interest yet.')}</p>}
  {project.interests.map(interest=><div className="project-row" key={interest.memberId}><div><strong>{name(interest.memberId)}</strong><span className="project-status">{label(interest.status,t)}</span></div>{interest.status==='pending'&&teamEditable&&<form className="project-controls academy-form" onSubmit={e=>change('accept',{...fields(e),memberId:interest.memberId})}><label>{t('Rol en el equipo','Team role')}<input required name="role" maxLength={100} placeholder={t('Ej. investigación','E.g. research')}/></label><div className="academy-actions"><button disabled={busy} className="primary" type="submit">{t('Incorporar','Approve member')}</button><button disabled={busy} className="secondary-button" type="button" onClick={()=>change('decline',{memberId:interest.memberId})}>{t('No seleccionar','Decline')}</button></div></form>}</div>)}
  <h3>{t('Participantes autorizados','Authorized participants')} ({project.members.length})</h3>
  {project.members.length===0&&<p>{t('La incorporación es manual y requiere aprobación.','Membership is manual and requires approval.')}</p>}
  {project.members.map(member=><div className="project-row" key={member.memberId}><div><strong>{name(member.memberId)}</strong><p>{member.role}</p></div>{teamEditable&&<details><summary>{t('Gestionar participante','Manage member')}</summary><form className="academy-form" onSubmit={e=>change('memberRole',{...fields(e),memberId:member.memberId})}><label>{t('Rol','Role')}<input name="role" required maxLength={100} defaultValue={member.role}/></label><button type="submit" className="secondary-button" disabled={busy}>{t('Guardar rol','Save role')}</button><button type="button" className="text-link" disabled={busy} onClick={()=>{if(window.confirm(t('¿Retirar el acceso de este participante al proyecto?','Remove this member’s access to the project?')))change('removeMember',{memberId:member.memberId})}}>{t('Retirar acceso','Remove access')}</button></form></details>}</div>)}
 </div>
 if(tab==='plan')return <div className="project-section" key={project.version}>
  <h3>{t('Hitos','Milestones')} ({project.milestones.length})</h3>
  {!project.milestones.length&&<p>{t('Sin hitos registrados.','No milestones yet.')}</p>}
  {project.milestones.map(item=><div className="project-row" key={item.id}><div><strong>{item.title}</strong><span className="project-status">{label(item.status,t)}</span><p>{item.dueDate}</p></div>{editable&&<details><summary>{t('Editar','Edit')}</summary><MilestoneEditor item={item} project={project} t={t} busy={busy} change={change}/></details>}</div>)}
  {editable&&<details className="project-add"><summary><Plus size={16}/>{t('Agregar hito','Add milestone')}</summary><MilestoneEditor project={project} t={t} busy={busy} change={change}/></details>}
  <h3>{t('Tareas','Tasks')} ({project.tasks.length})</h3>
  {!project.tasks.length&&<p>{t('Todavía no hay tareas.','No tasks yet.')}</p>}
  {project.tasks.map(item=><div className="project-row" key={item.id}><div><strong>{item.title}</strong><span className="project-status">{label(item.status,t)}</span><p>{item.memberId?name(item.memberId):t('Sin asignar','Unassigned')} · {item.dueDate}</p></div>{editable&&<details><summary>{t('Editar','Edit')}</summary><TaskEditor item={item} project={project} people={people} t={t} busy={busy} change={change}/></details>}</div>)}
  {editable&&<details className="project-add"><summary><Plus size={16}/>{t('Agregar tarea','Add task')}</summary><TaskEditor project={project} people={people} t={t} busy={busy} change={change}/></details>}
 </div>
 if(tab==='materials')return <div className="project-section" key={project.version}>
  <h3>{t('Recursos autorizados','Authorized resources')}</h3>
  {!project.resources.length&&<p>{t('Sin materiales todavía.','No materials yet.')}</p>}
  {project.resources.map(item=><div className="project-row" key={item.id}><a className="text-link" href={item.link} target="_blank" rel="noopener noreferrer">{item.title} <ExternalLink size={14}/></a>{editable&&<details><summary>{t('Gestionar recurso','Manage resource')}</summary><ResourceEditor item={item} t={t} busy={busy} change={change}/><button className="text-link" disabled={busy} onClick={()=>{if(window.confirm(t('¿Retirar este recurso?','Remove this resource?')))change('removeResource',{itemId:item.id})}}>{t('Retirar','Remove')}</button></details>}</div>)}
  {editable&&<details className="project-add"><summary><Plus size={16}/>{t('Agregar recurso','Add resource')}</summary><ResourceEditor t={t} busy={busy} change={change}/></details>}
  <h3>{t('Entregables','Submissions')}</h3>
  {!project.deliveries.length&&<p>{t('Los entregables enviados aparecen únicamente para su autor y coordinación.','Submissions are only visible to their author and coordination.')}</p>}
  {project.deliveries.map(item=><div key={item.id} className="project-row"><strong>{project.tasks.find(task=>task.id===item.taskId)?.title??t('Tarea','Task')} · {name(item.memberId)}</strong><span className="project-status">{label(item.status,t)}</span><p>{item.note}</p>{item.link&&<a href={item.link} className="text-link" target="_blank" rel="noopener noreferrer">{t('Ver entrega','View submission')} <ExternalLink size={14}/></a>}{item.status==='submitted'&&['active','completed'].includes(project.status)&&<button className="secondary-button" disabled={busy} onClick={()=>change('reviewDelivery',{itemId:item.id})}>{t('Marcar revisado','Mark reviewed')}</button>}</div>)}
 </div>
 return null
}
function StudentWorkspace({item,t,tab,busy,change}:{item:ProjectView;t:T;tab:string;busy:boolean;change:Change}){
 const workspace=item.workspace
 if(!workspace)return null
 if(tab==='team')return <div className="project-section"><h3>{t('Tu rol','Your role')}: {workspace.myRole}</h3><p>{t('Coordina las dudas con el equipo de CODED. No se comparten contactos personales en este espacio.','Contact CODED coordination for questions. Personal contact information is not shared here.')}</p>{workspace.members.map(member=><div className="project-row" key={member.number}><strong>{member.self?t('Tú','You'):t('Miembro','Member')+' '+member.number}</strong><p>{member.role}</p></div>)}</div>
 if(tab==='plan')return <div className="project-section">
  <h3>{t('Hitos','Milestones')}</h3>
  {workspace.milestones.length===0&&<p>{t('Sin hitos por ahora.','No milestones yet.')}</p>}
  {workspace.milestones.map(item=><div className="project-row" key={item.id}><strong>{item.title}</strong><span className="project-status">{label(item.status,t)}</span><p>{item.dueDate}</p></div>)}
  <h3>{t('Tareas','Tasks')}</h3>
  {workspace.tasks.length===0&&<p>{t('Sin tareas por ahora.','No tasks yet.')}</p>}
  {workspace.tasks.map(task=><div className="project-row" key={task.id}>
   <div><strong>{task.title}</strong><span className="project-status">{label(task.status,t)}</span>{task.description&&<p>{task.description}</p>}<p>{task.assignedToMe?t('Asignada a ti','Assigned to you'):task.assigneeNumber?t('Miembro','Member')+' '+task.assigneeNumber:t('Sin asignar','Unassigned')} · {task.dueDate}</p></div>
   {task.assignedToMe&&item.status==='active'&&<form className="academy-form project-controls" onSubmit={e=>change('taskStatus',{...fields(e),taskId:task.id})}><label>{t('Actualizar estado','Update status')}<select name="status" defaultValue={task.status}>{options(workStatuses,t)}</select></label><button className="secondary-button" disabled={busy} type="submit">{t('Guardar estado','Save status')}</button></form>}
  </div>)}
 </div>
 if(tab==='materials')return <div className="project-section" key={item.version}>
  <h3>{t('Recursos del proyecto','Project resources')}</h3>
  {workspace.resources.length===0&&<p>{t('Coordinación agregará los materiales autorizados aquí.','Coordination will add authorized materials here.')}</p>}
  {workspace.resources.map(resource=><div className="project-row" key={resource.id}><a href={resource.link} className="text-link" target="_blank" rel="noopener noreferrer">{resource.title} <ExternalLink size={14}/></a></div>)}
  <h3>{t('Mis entregables','My submissions')}</h3>
  <p>{t('Tu entrega se comparte solo con coordinación. No incluyas datos personales.','Your submission is shared only with coordination. Do not include personal information.')}</p>
  {workspace.tasks.filter(task=>task.assignedToMe).length===0&&<p>{t('No tienes tareas asignadas para realizar entregas.','You do not have assigned tasks for submissions.')}</p>}
  {workspace.tasks.filter(task=>task.assignedToMe).map(task=>{
   const delivery=workspace.myDeliveries.find(entry=>entry.taskId===task.id)
   return <div className="project-row" key={task.id}><strong>{task.title}</strong>{delivery&&<span className="project-status">{label(delivery.status,t)}</span>}
    {item.status==='active'&&delivery?.status!=='reviewed'?<form className="academy-form" onSubmit={e=>change('submit',{...fields(e),taskId:task.id})}><label>{t('Resumen de tu entrega','Submission summary')}<textarea name="note" required maxLength={1400} defaultValue={delivery?.note}/></label><label>{t('Enlace al material (opcional)','Material link (optional)')}<input type="url" name="link" maxLength={1200} defaultValue={delivery?.link}/></label><button className="primary" type="submit" disabled={busy}>{delivery?t('Actualizar entrega','Update submission'):t('Enviar a coordinación','Submit to coordination')}</button></form>:delivery?<><p>{delivery.note}</p>{delivery.link&&<a className="text-link" href={delivery.link} target="_blank" rel="noopener noreferrer">{t('Mi entrega','My submission')}</a>}</>:<p>{t('Sin entrega registrada.','No submission recorded.')}</p>}
   </div>
  })}
  {workspace.myDeliveries.filter(delivery=>!workspace.tasks.some(task=>task.id===delivery.taskId&&task.assignedToMe)).map(delivery=><div key={delivery.id} className="project-row"><strong>{t('Entrega anterior','Previous submission')}</strong><p>{delivery.note}</p><span className="project-status">{label(delivery.status,t)}</span></div>)}
 </div>
 return null
}

export default function Projects({data}:{data:HubData}){
 const language=useContext(LanguageContext),t:T=(es,en)=>language==='en'?en:es
 const admin=data.user.role==='admin',star=data.user.role==='star'
 const scope=data.user.id+':'+data.user.role+':'+(data.user.reviewer?.id??'main'),scopeRef=useRef(scope)
 scopeRef.current=scope
 const [loadedScope,setLoadedScope]=useState(''),[page,setPage]=useState(1)
 const [items,setItems]=useState<ProjectView[]>([]),[people,setPeople]=useState<Person[]>([])
 const [query,setQuery]=useState(''),[status,setStatus]=useState(''),[category,setCategory]=useState('')
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[toast,setToast]=useState(''),[reload,setReload]=useState(0)
 const [openId,setOpenId]=useState(''),[tab,setTab]=useState('overview'),[editor,setEditor]=useState<CollaborativeProject|'new'|null>(null)
 useEffect(()=>{
  const controller=new AbortController();setPage(1);setLoading(true);setPeople([]);setItems([]);setError('');setLoadedScope('');setEditor(null);setOpenId('');setToast('');setBusy(false)
  void(async()=>{try{
   const response=await workspaceFetch('/api/projects',{cache:'no-store',signal:controller.signal});const result=await response.json()
   if(!response.ok)throw new Error(result.error)
   if(!controller.signal.aborted){setItems(result.items);setPeople(result.people);setLoadedScope(scope)}
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'unavailable')}
  finally{if(!controller.signal.aborted)setLoading(false)}})()
  return()=>controller.abort()
 },[scope,reload])
 async function mutate(payload:Record<string,unknown>){
  setBusy(true);setError('');setToast('')
  try{
   const response=await workspaceFetch('/api/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)})
   const result=await response.json();if(scopeRef.current!==scope)return;if(!response.ok){throw new Error(result.error)}
   const value:ProjectView=result.item
   setItems(current=>orderedProjects([...current.filter(item=>item.id!==value.id),value]))
   if(payload.action==='save'){setEditor(null);setOpenId(value.id);setTab('overview');setPage(1);setStatus('');setCategory('');setQuery('')}
   setToast(t('Cambios guardados.','Changes saved.'))
  }catch(e){if(scopeRef.current===scope)setError(e instanceof Error?e.message:'unavailable')}finally{if(scopeRef.current===scope)setBusy(false)}
 }
 const current=loadedScope===scope?items.find(item=>item.id===openId):undefined
 const change:Change=(action,fields={})=>{if(current)void mutate({...fields,action,projectId:current.id,version:current.version})}
 const visible=(loadedScope===scope?items:[]).filter(item=>(!status||item.status===status)&&(!category||item.category===category)&&matchesAcademySearch(query,[item.title,item.englishTitle,item.description,item.englishDescription,item.skills,item.englishSkills,...(labels[item.category]??[])]))
 const pageSize=12,pageCount=Math.max(1,Math.ceil(visible.length/pageSize)),currentPage=Math.min(page,pageCount),pageStart=(currentPage-1)*pageSize
 const pageItems=visible.slice(pageStart,pageStart+pageSize)
 useEffect(()=>{if(page>pageCount)setPage(pageCount)},[page,pageCount])
 const open=(id:string)=>{setOpenId(id);setTab('overview');setError('');setToast('')}
 const close=()=>{if(!busy){setError('');setToast('');setEditor(null);setOpenId('')}}
 return <section className="academy-page" aria-labelledby="projects-title">
  <header className={data.user.role==='star'?'academy-header illustrated-heading':'academy-header'}><div><span className="academy-eyebrow"><FolderKanban size={16}/> {t('Colabora con tu comunidad','Collaborate with your community')}</span><h1 id="projects-title">{t('Proyectos internacionales','International projects')}</h1><p>{t('Proyectos supervisados por coordinación. Explora objetivos, solicita participar y sigue tu trabajo.','Learn as a team with projects organized and supervised by coordination. Explore goals, express interest and track your work.')}</p></div>{data.user.role==='star'&&<SectionPhoto scene="formula" focus="50% 53%"/>}{admin&&<button className="primary" disabled={loading||busy} onClick={()=>{setError('');setEditor('new')}}><Plus size={18}/> {t('Nuevo proyecto','New project')}</button>}</header>
  <div className="academy-filters">
   <label><span>{t('Buscar','Search')}</span><input value={query} onChange={e=>{setPage(1);setQuery(e.target.value)}} placeholder={t('Nombre o habilidad','Name or skill')}/></label>
   <label>{t('Categoría','Category')}<select value={category} onChange={e=>{setPage(1);setCategory(e.target.value)}}><option value="">{t('Todas las categorías','All categories')}</option>{options(projectCategories,t)}</select></label>
   <label>{t('Estado','Status')}<select value={status} onChange={e=>{setPage(1);setStatus(e.target.value)}}><option value="">{t('Todos los estados','All statuses')}</option>{options(admin?projectStatuses:['open','active','completed'],t)}</select></label>
  </div>
  {error&&!current&&!editor&&<p role="alert" className="academy-error">{reason(error,t)} <button className="text-link" onClick={()=>setReload(x=>x+1)}>{t('Reintentar','Retry')}</button></p>}
  {loading?<p role="status">{t('Cargando proyectos…','Loading projects…')}</p>:!visible.length?<div className="academy-empty"><Users size={32}/><h2>{t('No hay proyectos disponibles','No projects available')}</h2><p>{admin?t('Crea un borrador cuando exista un proyecto autorizado.','Create a draft when an authorized project exists.'):t('Cuando coordinación publique proyectos, podrás consultarlos aquí.','When coordination publishes projects, you will find them here.')}</p>{!admin&&(query||category||status)&&<button className="secondary-button" onClick={()=>{setPage(1);setStatus('');setCategory('');setQuery('')}}>{t('Limpiar filtros','Clear filters')}</button>}</div>:<><div className="academy-grid" id="projects-cards">
   {pageItems.map(item=><article className="academy-card" key={item.id}>
    {star&&<div className="project-category-image"><Image src={'/photos/visual/'+projectPhotos[item.category]+'.webp'} fill loading="lazy" sizes="(max-width:700px) 90vw, 410px" alt=""/><span>{t('Foto de referencia','Reference photo')}</span></div>}
    <div className="academy-badges"><span>{label(item.category,t)}</span><span>{label(item.status,t)}</span>{item.joined&&<span>{t('Mi proyecto','My project')}</span>}{item.myInterest&&!item.joined&&<span>{label(item.myInterest,t)}</span>}</div>
    <h2>{show(item.title,item.englishTitle,language)}</h2><p>{show(item.objective,item.englishObjective,language)}</p>
    <div className="project-card-info"><CalendarDays size={17}/><span>{fmt(item.startDate,language==='en')} – {fmt(item.dueDate,language==='en')}</span></div>
    {item.skills&&<p className="academy-note">{t('Habilidades','Skills')}: {show(item.skills,item.englishSkills,language)}</p>}
    {admin&&item.managed&&<p className="project-card-info"><Users size={17}/>{item.managed.members.length} {t('miembros','members')} · {item.managed.interests.filter(x=>x.status==='pending').length} {t('solicitudes','requests')}</p>}
    <div className="academy-actions"><button className="secondary-button" onClick={()=>open(item.id)}>{admin?t('Gestionar','Manage'):item.joined?t('Mi espacio','My workspace'):t('Ver proyecto','View project')} <ArrowRight size={16}/></button></div>
   </article>)}
  </div>
  <nav className="academy-pagination" aria-label={t('Páginas de resultados','Result pages')}>
   <span role="status">{t(`${pageStart+1}–${Math.min(pageStart+pageSize,visible.length)} de ${visible.length}`,`${pageStart+1}–${Math.min(pageStart+pageSize,visible.length)} of ${visible.length}`)}</span>
   {pageCount>1&&<div>
    <button type="button" className="secondary-button" aria-controls="projects-cards" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)}>{t('Anterior','Previous')}</button>
    <span className="academy-page-index" aria-live="polite">{t(`Página ${currentPage} de ${pageCount}`,`Page ${currentPage} of ${pageCount}`)}</span>
    <button type="button" className="secondary-button" aria-controls="projects-cards" disabled={currentPage>=pageCount} onClick={()=>setPage(currentPage+1)}>{t('Siguiente','Next')}</button>
   </div>}
  </nav></>}
  {current&&!editor&&<Dialog title={show(current.title,current.englishTitle,language)} onClose={close} className="academy-editor project-detail">
   <div className="academy-badges"><span>{label(current.category,t)}</span><span>{label(current.status,t)}</span>{current.myInterest&&<span>{label(current.myInterest,t)}</span>}</div>
   {(current.workspace||current.managed)&&<nav className="project-tabs" aria-label={t('Secciones del proyecto','Project sections')}>{[['overview',t('Información','Overview')],['team',t('Equipo','Team')],['plan',t('Plan de trabajo','Work plan')],['materials',t('Recursos y entregas','Resources and submissions')]].map(([id,name])=><button key={id} type="button" className="secondary-button" aria-current={tab===id?'page':undefined} onClick={()=>{setTab(id);setError('');setToast('')}}>{name}</button>)}</nav>}
   {error&&<p role="alert" className="academy-error">{reason(error,t)}{error==='stale'&&<> <button className="text-link" onClick={()=>setReload(x=>x+1)}>{t('Actualizar proyectos','Refresh projects')}</button></>}</p>}{toast&&<p role="status" className="academy-success">{toast}</p>}
   {tab==='overview'&&<div className="project-section">
    <h3>{t('Objetivo','Objective')}</h3><p>{show(current.objective,current.englishObjective,language)||'—'}</p>
    <h3>{t('Descripción','Description')}</h3><p>{show(current.description,current.englishDescription,language)||'—'}</p>
    <div className="project-card-info"><CalendarDays size={18}/>{fmt(current.startDate,language==='en')} – {fmt(current.dueDate,language==='en')}</div>
    <h3>{t('Habilidades necesarias','Required skills')}</h3><p>{show(current.skills,current.englishSkills,language)||t('No especificadas','Not specified')}</p>
    <div className="academy-note">{t('Participación supervisada por coordinación. Las solicitudes requieren aprobación y el espacio interno es privado.','Participation is supervised by coordination. Requests need approval and the project workspace is private.')}</div>
    {admin&&current.managed&&<button className="primary" disabled={busy} onClick={()=>{setError('');setEditor(current.managed!)}}>{t('Editar información y estado','Edit information and status')}</button>}
    {star&&!current.joined&&canExpressInterest(current.status)&&(current.myInterest==='pending'?<><p>{t('Tu interés está pendiente de revisión.','Your request is awaiting review.')}</p><button className="secondary-button" disabled={busy} onClick={()=>change('withdraw')}>{t('Retirar interés','Withdraw interest')}</button></>:<button className="primary" disabled={busy} onClick={()=>change('interest')}>{t('Me interesa participar','I am interested in joining')}</button>)}
    {current.joined&&<button className="primary" onClick={()=>setTab('plan')}><ClipboardList size={17}/> {t('Ver mi plan de trabajo','View my work plan')}</button>}
   </div>}
   {current.managed&&tab!=='overview'&&<ProjectAdmin project={current.managed} people={people} t={t} busy={busy} change={change} tab={tab}/>}
   {current.workspace&&tab!=='overview'&&<StudentWorkspace item={current} t={t} busy={busy} change={change} tab={tab}/>}
  </Dialog>}
  {admin&&loadedScope===scope&&editor&&<ProjectEditor item={editor==='new'?undefined:editor} people={people} userId={data.user.id} t={t} busy={busy} error={error} onRefresh={()=>setReload(x=>x+1)} onClose={()=>{if(!busy){setEditor(null);setError('')}}} onSave={input=>void mutate(input)}/>}
 </section>
}
