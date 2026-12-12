import 'server-only'
import { randomUUID } from 'node:crypto'
import { records, saveRecord, snapshot } from './store'
import { assertAccountAccess, directoryUsers } from './user-directory'
import { withHubStore } from './review-session'
import type { User } from './types'
import { generationError, generationId, generationView,validateGeneration,validateMembership,type Generation,type GenerationMember,type HubJourney } from './generations'
import type { Activity,ActivityRegistration } from './activities'

const collection='academy_generations', memberCollection='academy_generation_members'
export async function generationsFor(user:User) {
  return withHubStore(user,async()=>{
    await assertAccountAccess(user)
    if(user.role!=='admin'&&user.role!=='star')generationError('forbidden',403)
    const generations=await records<Generation>(collection),members=await records<GenerationMember>(memberCollection)
    const items=generations.flatMap(group=>generationView(group,members,user)??[]).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
    const jdp=await snapshot(), activities=await records<Activity>('academy_activities')
    const activityRegistrations=await records<ActivityRegistration>('academy_activity_registrations')
    function journey(starId:string):HubJourney{
      const owned=activityRegistrations.filter(item=>item.starId===starId&&item.status==='confirmed'&&item.attendance==='present')
      const registered=jdp.registrations.filter(item=>item.userId===starId&&item.status==='confirmed')
      const attendedActivities=activities.filter(activity=>owned.some(item=>item.activityId===activity.id)).map(({title,englishTitle,startsAt})=>({title,englishTitle,startsAt}))
      const meetings=jdp.meetings.filter(meeting=>registered.some(item=>item.meetingId===meeting.id)).map(({title,startsAt})=>({title,startsAt}))
      return {confirmedJdps:meetings.length,attendedActivities:attendedActivities.length,jdps:meetings,activities:attendedActivities}
    }
    if(user.role==='admin'){
      const activeStars=(await directoryUsers()).filter(member=>member.role==='star'||member.roles?.includes('star'))
      const stars=(await directoryUsers(true)).filter(member=>member.role==='star'||member.roles?.includes('star')).map(({id,name})=>({id,name,active:activeStars.some(star=>star.id===id)}))
      const starIds=[...new Set(members.map(member=>member.starId))]
      return {items,stars,journeys:Object.fromEntries(starIds.map(id=>[id,journey(id)]))}
    }
    return {items,stars:[],hub:journey(user.id)}
  })
}
export async function changeGeneration(user:User,input:Record<string,unknown>) {
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  if(user.role!=='admin')generationError('forbidden',403)
  const all=await records<Generation>(collection),members=await records<GenerationMember>(memberCollection)
  const id=input.id===undefined?'':generationId(input.id)
  const group=id?all.find(item=>item.id===id):undefined
  if(id&&!group)generationError('notFound',404)
  const now=new Date().toISOString()
  if(input.action==='save'){
    if(group&&(group.version!==input.version||group.status==='archived'))generationError('stale',409)
    const fields=validateGeneration(input)
    const saved:Generation={...fields,id:group?.id??randomUUID(),status:'active',version:(group?.version??0)+1,createdAt:group?.createdAt??now,updatedAt:now}
    await saveRecord(collection,saved.id,saved)
    return {ok:true}
  }
  if(!group)generationError('notFound',404)
  if(input.action==='archive'){
    if(group.version!==input.version||group.status==='archived')generationError('stale',409)
    await saveRecord(collection,group.id,{...group,status:'archived',version:group.version+1,updatedAt:now,archivedAt:now})
    return {ok:true}
  }
  if(input.action==='member'){
    if(group.status==='archived')generationError('closed',409)
    const starId=input.starId
    if(typeof starId!=='string')generationError('invalid')
    const roster=(await directoryUsers(true)).filter(candidate=>candidate.role==='star'||candidate.roles?.includes('star'))
    if(!roster.some(star=>star.id===starId))generationError('notFound',404)
    const existing=members.find(member=>member.generationId===group.id&&member.starId===starId)
    if(existing&&existing.version!==input.version)generationError('stale',409)
    if(!existing&&!(await directoryUsers()).some(star=>star.id===starId&&(star.role==='star'||star.roles?.includes('star'))))generationError('forbidden',403)
    const fields=validateMembership(input)
    const previousHistory=existing?.history??[]
    const history=[...previousHistory,{at:now,status:fields.status,source:fields.source,programs:fields.programs,responsibility:fields.responsibility}]
    const id=existing?.id??randomUUID()
    const saved:GenerationMember={...fields,id,generationId:group.id,starId,joinedAt:existing?.joinedAt??now,updatedAt:now,version:(existing?.version??0)+1,history}
    await saveRecord(memberCollection,id,saved)
    return {ok:true}
  }
  return generationError('invalid')
 })
}

// Call only inside an authorized scoped institutional report. No student identifiers.
export async function generationReport(start:string,end:string) {
  const generations=await records<Generation>(collection),members=await records<GenerationMember>(memberCollection)
  return generations.map(group=>{
    const groupMembers=members.filter(member=>member.generationId===group.id)
    const joined=groupMembers.filter(member=>member.joinedAt>=start&&member.joinedAt<end)
    const atEnd=groupMembers.filter(member=>member.joinedAt<end)
    // Determine status using the actual membership history at the report boundary.
    const states=atEnd.map(member=>[...member.history].reverse().find(history=>history.at<end)).filter(Boolean)
    return {title:group.title,edition:group.edition,status:group.archivedAt&&group.archivedAt<end?'archived' as const:'active' as const,createdAt:group.createdAt,joined:joined.length,total:atEnd.length,
      active:states.filter(item=>item?.status==='active').length,alumni:states.filter(item=>item?.status==='alumni').length,
      inactive:states.filter(item=>item?.status==='inactive').length,verified:states.filter(item=>item?.source==='verified').length}
  }).filter(group=>group.createdAt<end)
}
