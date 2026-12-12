import 'server-only'
import {randomUUID} from 'node:crypto'
import {currentDatabaseScope} from './database'
import {withHubStore,reviewSchema} from './review-session'
import {assertAccountAccess} from './user-directory'
import {records,saveRecord} from './store'
import type {User} from './types'
import {WorkflowError} from './workflow-error'
import type {Activity,ActivityRegistration} from './activities'
import type {CollaborativeProject} from './projects'
import {projectCollection} from './projects'
import type {Generation,GenerationMember} from './generations'
import type {Survey} from './surveys'
import type {Opportunity} from './opportunities'
import {changePortfolio} from './portfolio-store'
import {users as examples} from './demo-users'

/** Opt-in sample data, only inside the reviewer's private fictional schema.
 * Reopening within a week is idempotent, and previous records are never replaced.
 * No network, publication notices, real accounts, or real institutional claims. */
export async function prepareEducationTour(user:User){
 if(user.role!=='admin'||user.reviewer||process.env.CODED_ALLOW_REAL_ACCOUNTS==='true')
  throw new WorkflowError('La demostración solo está disponible en el espacio de prueba.',403)
 const actor:User={...user,reviewer:{id:user.id,name:user.name}}
 return withHubStore(actor,async()=>{
  await assertAccountAccess(actor)
  if(currentDatabaseScope()!==reviewSchema(user.id))throw new WorkflowError('Espacio de prueba inválido.',403)
  const markers=await records<{until:string}>('education_tour_demo')
  const now=new Date(),stamp=now.toISOString(),shift=(days:number)=>new Date(+now+days*86400000).toISOString(),date=(days:number)=>shift(days).slice(0,10)
  if(markers.some(m=>Date.parse(m.until)>+now))return
  const activityBase={id:randomUUID(),title:'Demostración · Taller de prototipos',englishTitle:'Demo · Prototyping workshop',description:'Ejercicio ficticio para revisar cupos, solicitudes y materiales.',englishDescription:'Fictional exercise to review places, applications and materials.',requirements:'Ejemplo de coordinación; no es una convocatoria.',category:'robotics' as const,mode:'online' as const,instructor:'Equipo de prueba',location:'',startsAt:shift(4),zone:'America/New_York',duration:45,capacity:8,accessUrl:'https://example.com/demo',materials:[],status:'published' as const,version:1,createdAt:stamp,updatedAt:stamp,publishedAt:stamp}
  const activity:Activity=activityBase
  const past:Activity={...activity,id:randomUUID(),title:'Demostración · Actividad finalizada',englishTitle:'Demo · Completed activity',startsAt:shift(-2),status:'completed',createdAt:shift(-4),publishedAt:shift(-4)}
  await saveRecord('academy_activities',activity.id,activity)
  await saveRecord('academy_activities',past.id,past)
  const reg=(activityId:string,starId:string,status:ActivityRegistration['status'],attendance:ActivityRegistration['attendance']):ActivityRegistration=>({id:randomUUID(),activityId,starId,status,attendance,requestedAt:stamp,updatedAt:stamp,version:1})
  for(const r of [reg(activity.id,'star-1','confirmed','unrecorded'),reg(activity.id,'star-2','pending','unrecorded'),reg(past.id,'star-1','confirmed','present')])await saveRecord('academy_activity_registrations',r.id,r)
  const milestone={id:randomUUID(),title:'Boceto común · Demo',dueDate:date(5),status:'doing' as const}
  const task={id:randomUUID(),title:'Preparar un boceto',description:'Entrega de ensayo sin datos personales.',dueDate:date(4),milestoneId:milestone.id,memberId:'star-1',status:'todo' as const}
  const project:CollaborativeProject={id:randomUUID(),version:1,title:'Demostración · Soluciones sostenibles',englishTitle:'Demo · Sustainable solutions',objective:'Ejemplo de trabajo colaborativo.',englishObjective:'Fictional collaboration example.',description:'Caso de prueba, no un proyecto institucional activo.',englishDescription:'Fictional case, not an active institutional project.',category:'sustainability',skills:'Diseño y comunicación',englishSkills:'Design and communication',ownerId:'host-1',startDate:date(0),dueDate:date(14),status:'active',createdAt:stamp,updatedAt:stamp,interests:[{memberId:'star-2',status:'pending',createdAt:stamp,updatedAt:stamp}],members:[{memberId:'star-1',role:'Diseño · Demo',joinedAt:stamp}],milestones:[milestone],tasks:[task],resources:[],deliveries:[]}
  await saveRecord(projectCollection,project.id,project)
  const group:Generation={id:randomUUID(),title:'Generación de prueba',englishTitle:'Fictional cohort',edition:'Demostración',description:'Grupo ficticio para explicar el registro privado.',englishDescription:'Fictional group to explain private records.',program:'',status:'active',version:1,createdAt:stamp,updatedAt:stamp}
  await saveRecord('academy_generations',group.id,group)
  const member:GenerationMember={id:randomUUID(),generationId:group.id,starId:'star-1',status:'active',source:'declared',programs:['Orlando'],responsibility:'Ejemplo, sin validez oficial',verification:'',joinedAt:stamp,updatedAt:stamp,version:1,history:[{at:stamp,status:'active',source:'declared',programs:['Orlando'],responsibility:'Ejemplo'}]}
  await saveRecord('academy_generation_members',member.id,member)
  const survey:Survey&{responseCount:number}={id:randomUUID(),version:1,title:'Demostración · Interés en formación',description:'Encuesta ficticia para revisar el flujo. / Fictional survey for the walkthrough.',topic:'training',audience:'star',privacy:'confidential',opensAt:shift(-.01),closesAt:shift(7),status:'published',questions:[{prompt:'¿Te resultó útil el ejemplo? / Was this example useful?',kind:'scale',options:[]}],responseCount:0,updatedAt:stamp,publishedAt:stamp}
  await saveRecord('academy_surveys',survey.id,survey)
  const opportunity:Opportunity={id:randomUUID(),title:'Demostración · Reto de diseño (no convocatoria real)',englishTitle:'Demo · Design challenge (not a real event)',description:'Ejemplo ficticio para explorar los filtros. No hay inscripción externa.',englishDescription:'Fictional example for exploring the filters. No external enrollment.',organizer:'Equipo ficticio',category:'steam',origin:'external',relatedProgram:'',format:'online',language:'multiple',cost:'free',amount:null,currency:'',deadline:date(8),deadlineZone:'UTC',eventDate:date(10),location:'',requirements:'Solo demostración',officialLink:'https://example.com/demo',sourceLink:'https://example.com/demo',featured:false,status:'published',version:1,createdAt:stamp,updatedAt:stamp,review:{approvedAt:stamp,approvedBy:actor.id},editor:{verification:'Ficticio, no es convocatoria real.',publishedBefore:true}}
  await saveRecord('opportunities',opportunity.id,opportunity)
  const star=examples.find(u=>u.id==='star-1')!
  // Keep portfolio private; skip only a full fictional portfolio.
  try{await changePortfolio({...star,reviewer:actor.reviewer},{action:'save',id:randomUUID(),version:0,category:'learning',title:'Demostración · Aprendizaje en equipo',description:'Entrada ficticia privada para enseñar la trayectoria.',month:stamp.slice(0,7)})}catch(error){if(!(error instanceof WorkflowError)||error.message!=='portfolio_full')throw error}
  await saveRecord('education_tour_demo',randomUUID(),{until:shift(7)})
 })
}
