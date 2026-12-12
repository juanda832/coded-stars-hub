import 'server-only'
import {randomUUID} from 'node:crypto'
import {records,saveRecord} from './store'
import {withHubStore} from './review-session'
import {assertAccountAccess,directoryUsers} from './user-directory'
import {hasAssignedRole} from './account-roles'
import type {User} from './types'
import {
 type CollaborativeProject,type ProjectDelivery,type ProjectTask,type ProjectMilestone,type ProjectResource,
 type ProjectView,projectCollection,projectError,normalizeProject,projectView,isProjectVisible,orderedProjects,projectText,projectSharedText,
 projectDate,projectChoice,projectLink,canExpressInterest,canTransitionProject,workStatuses,
} from './projects'

async function projects(){return records<CollaborativeProject>(projectCollection)}
export async function visibleProjects(user:User){
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  const items=orderedProjects((await projects()).flatMap(project=>projectView(project,user.id,user.role)??[]))
  const people=user.role==='admin'?(await directoryUsers()).map(person=>({id:person.id,name:person.name,isStar:hasAssignedRole(person,'star'),isStaff:hasAssignedRole(person,'host')||hasAssignedRole(person,'admin')})):[]
  return {items,people}
 })
}
function replace<T extends {id:string}>(items:T[],item:T){return [...items.filter(x=>x.id!==item.id),item]}
function requiredId(input:unknown){return projectText(input,140,1)}
function existing<T extends {id:string}>(items:T[],input:unknown){
 const id=requiredId(input)
 return items.find(item=>item.id===id)??projectError('notFound',404)
}
function requireProgress(project:CollaborativeProject){
 if(!['open','active'].includes(project.status))return projectError('notOpen',409)
}
function dateInProject(value:unknown,project:CollaborativeProject){
 const date=projectDate(value,true)
 if((project.startDate&&date<project.startDate)||(project.dueDate&&date>project.dueDate))return projectError('invalidDate')
 return date
}
function ensureLimit<T>(items:T[],max:number){if(items.length>=max)return projectError('limit',409)}
export async function mutateProject(user:User,input:Record<string,unknown>){
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  const action=projectText(input.action,40,1),now=new Date().toISOString()
  if(user.role==='host'||user.role==='star'&&!['interest','withdraw','taskStatus','submit'].includes(action))return projectError('forbidden',403)
  let project=(typeof input.projectId==='string'?(await projects()).find(x=>x.id===input.projectId):undefined)
  if(action==='save'&&user.role==='admin'){
   if(input.projectId&&!project)return projectError('notFound',404)
   if(project&&project.version!==input.version)return projectError('stale',409)
   const fields=normalizeProject(input)
   const owner=(await directoryUsers()).find(person=>person.id===fields.ownerId&&(hasAssignedRole(person,'admin')||hasAssignedRole(person,'host')))
   if(!owner)return projectError('invalidOwner')
   if(!canTransitionProject(project?.status,fields.status))return projectError('notOpen',409)
   if(project&&(project.tasks.some(task=>task.dueDate<fields.startDate||task.dueDate>fields.dueDate)||
      project.milestones.some(item=>item.dueDate<fields.startDate||item.dueDate>fields.dueDate)))return projectError('invalidDate')
   project={...fields,id:project?.id??randomUUID(),version:project?.version??0,createdAt:project?.createdAt??now,updatedAt:now,
    completedAt:fields.status==='completed'?(project?.completedAt??now):project?.completedAt,
    interests:project?.interests??[],members:project?.members??[],milestones:project?.milestones??[],tasks:project?.tasks??[],resources:project?.resources??[],deliveries:project?.deliveries??[]}
  }else{
   if(!project)return projectError('notFound',404)
   if(user.role==='star'){
    if(!isProjectVisible(project.status))return projectError('notFound',404)
    const existingInterest=project.interests.find(item=>item.memberId===user.id)
    if(action==='interest'||action==='withdraw'){
     requireProgress(project)
     if(project.members.some(item=>item.memberId===user.id))return projectError('alreadyJoined',409)
     if(action==='withdraw'&&existingInterest?.status!=='pending')return projectError('invalid')
     if(action==='interest'&&existingInterest?.status==='pending')return projectView(project,user.id,user.role)
     const interest={memberId:user.id,status:action==='withdraw'?'withdrawn' as const:'pending' as const,createdAt:action==='interest'?now:existingInterest!.createdAt,updatedAt:now}
     if(!existingInterest)ensureLimit(project.interests,500)
     project.interests=[...project.interests.filter(item=>item.memberId!==user.id),interest]
    }else if(action==='taskStatus'||action==='submit'){
     if(project.status!=='active')return projectError('notOpen',409)
     if(!project.members.some(item=>item.memberId===user.id))return projectError('forbidden',403)
     const task=existing(project.tasks,input.taskId)
     if(task.memberId!==user.id)return projectError('forbidden',403)
     if(action==='taskStatus')project.tasks=replace(project.tasks,{...task,status:projectChoice(input.status,workStatuses)})
     else{
      const previous=project.deliveries.find(item=>item.taskId===task.id&&item.memberId===user.id)
      if(previous?.status==='reviewed')return projectError('reviewed',409)
      if(!previous)ensureLimit(project.deliveries,100)
      const delivery:ProjectDelivery={id:previous?.id??randomUUID(),taskId:task.id,memberId:user.id,note:projectText(input.note,1400,3),link:projectLink(input.link),status:'submitted',updatedAt:now}
      project.deliveries=replace(project.deliveries,delivery)
     }
    }else return projectError('forbidden',403)
   }else{
    if(user.role!=='admin')return projectError('forbidden',403)
    if(project.version!==input.version)return projectError('stale',409)
    if(action==='accept'||action==='decline'||action==='removeMember'||action==='memberRole'){
     requireProgress(project)
     const id=requiredId(input.memberId)
     const interest=project.interests.find(item=>item.memberId===id)
     const member=project.members.find(item=>item.memberId===id)
     if(action==='accept'){
      if(member||!interest||interest.status!=='pending')return projectError('invalid')
      if(!(await directoryUsers()).some(person=>person.id===id&&hasAssignedRole(person,'star')))return projectError('inactiveMember',409)
      ensureLimit(project.members,100)
      project.members=[...project.members,{memberId:id,role:projectSharedText(input.role,100,2),joinedAt:now}]
      project.interests=project.interests.map(item=>item.memberId===id?{...item,status:'accepted',updatedAt:now}:item)
     }else if(action==='decline'){
      if(!interest||interest.status!=='pending')return projectError('invalid')
      project.interests=project.interests.map(item=>item.memberId===id?{...item,status:'declined',updatedAt:now}:item)
     }else if(action==='memberRole'){
      if(!member)return projectError('notFound',404)
      project.members=project.members.map(item=>item.memberId===id?{...item,role:projectSharedText(input.role,100,2)}:item)
     }else{
      if(!member)return projectError('notFound',404)
      project.members=project.members.filter(item=>item.memberId!==id)
      project.interests=project.interests.map(item=>item.memberId===id?{...item,status:'declined',updatedAt:now}:item)
      project.tasks=project.tasks.map(item=>item.memberId===id?{...item,memberId:''}:item)
     }
    }else if(action==='reviewDelivery'){
     if(!['active','completed'].includes(project.status))return projectError('notOpen',409)
     const delivery=existing(project.deliveries,input.itemId)
     project.deliveries=replace(project.deliveries,{...delivery,status:'reviewed',updatedAt:now})
    }else{
     if(!['draft','open','active'].includes(project.status))return projectError('notOpen',409)
     if(action==='saveMilestone'){
      const previous=input.itemId?existing(project.milestones,input.itemId):undefined
      if(!previous)ensureLimit(project.milestones,30)
      const milestone:ProjectMilestone={id:previous?.id??randomUUID(),title:projectSharedText(input.title,140,3),dueDate:dateInProject(input.dueDate,project),status:projectChoice(input.status,workStatuses)}
      project.milestones=replace(project.milestones,milestone)
     }else if(action==='saveTask'){
      const previous=input.itemId?existing(project.tasks,input.itemId):undefined
      if(!previous)ensureLimit(project.tasks,100)
      const memberId=projectText(input.memberId,140),milestoneId=projectText(input.milestoneId,140)
      if(memberId&&!project.members.some(item=>item.memberId===memberId)||milestoneId&&!project.milestones.some(item=>item.id===milestoneId))return projectError('invalid')
      const task:ProjectTask={id:previous?.id??randomUUID(),title:projectSharedText(input.title,140,3),description:projectSharedText(input.description,700),status:projectChoice(input.status,workStatuses),dueDate:dateInProject(input.dueDate,project),memberId,milestoneId}
      project.tasks=replace(project.tasks,task)
     }else if(action==='saveResource'){
      const previous=input.itemId?existing(project.resources,input.itemId):undefined
      if(!previous)ensureLimit(project.resources,40)
      if(input.confirmed!==true)return projectError('reviewNeeded')
      const resource:ProjectResource={id:previous?.id??randomUUID(),title:projectSharedText(input.title,140,3),link:projectLink(input.link,true)}
      project.resources=replace(project.resources,resource)
     }else if(action==='removeResource'){
      const resource=existing(project.resources,input.itemId)
      project.resources=project.resources.filter(item=>item.id!==resource.id)
     }else return projectError('invalid')
    }
   }
  }
  if(!project)return projectError('notFound',404)
  project.version+=1
  project.updatedAt=now
  await saveRecord(projectCollection,project.id,project)
  return projectView(project,user.id,user.role)
 })
}
// Query inside an authorized admin withHubStore transaction. Participant counts are distinct authorized members in open/active projects.
export async function projectMetrics(from:string,to:string){
 const items=await projects(),active=items.filter(item=>item.status==='active'||item.status==='open')
 return {active:active.length,completedInPeriod:items.filter(item=>item.completedAt&&item.completedAt>=from&&item.completedAt<to).length,
  participants:new Set(active.flatMap(item=>item.members.map(member=>member.memberId))).size,
  interests:items.flatMap(item=>item.interests).filter(item=>item.createdAt>=from&&item.createdAt<to).length}
}
