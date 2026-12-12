import 'server-only'
import { randomUUID } from 'node:crypto'
import { records, saveRecord } from './store'
import { assertAccountAccess, directoryUsers } from './user-directory'
import { withHubStore } from './review-session'
import type { User } from './types'
import { activityEnd, activityOpen, activityError, activityTotals, activityReportingStatus, attendanceStatuses, expectedId, validateActivity, viewActivity,
  type Activity, type ActivityRegistration, type ActivityStatus } from './activities'

const itemsCollection='academy_activities'
const registrationsCollection='academy_activity_registrations'

export async function activitiesFor(user:User) {
  return withHubStore(user,async()=>{
    await assertAccountAccess(user)
    if(user.role!=='admin'&&user.role!=='star')activityError('forbidden',403)
    const [activities,registrations]=await Promise.all([records<Activity>(itemsCollection),records<ActivityRegistration>(registrationsCollection)])
    const items=activities.flatMap(activity=>viewActivity(activity,registrations,user)??[]).sort((a,b)=>a.startsAt.localeCompare(b.startsAt))
    const members=user.role==='admin'?(await directoryUsers(true)).filter(candidate=>candidate.role==='star'||candidate.roles?.includes('star')).map(({id,name})=>({id,name})):[]
    return {items,members}
  })
}
export async function changeActivity(user:User,input:Record<string,unknown>) {
  return withHubStore(user,async()=>{
    await assertAccountAccess(user)
    if(user.role!=='admin'&&user.role!=='star')activityError('forbidden',403)
    const action=input.action
    const time=new Date().toISOString(),now=Date.parse(time)
    const activities=await records<Activity>(itemsCollection)
    const all=await records<ActivityRegistration>(registrationsCollection)
    const id=input.id===undefined?'':expectedId(input.id)
    const original=id?activities.find(item=>item.id===id):undefined
    if(id&&!original)activityError('notFound',404)
    if(action==='save') {
      if(user.role!=='admin')activityError('forbidden',403)
      const status=input.status
      if(status!=='draft'&&status!=='published')activityError('invalid')
      if(original&&(!['draft','published'].includes(original.status)||original.version!==input.version))activityError('stale',409)
      if(original?.status==='published'&&status==='draft')activityError('invalidTransition',409)
      const fields=validateActivity(input,status==='published',now)
      const activityId=original?.id??randomUUID()
      if(fields.capacity<all.filter(item=>item.activityId===activityId&&item.status==='confirmed').length)activityError('capacity',409)
      const saved:Activity={...fields,id:activityId,status,version:(original?.version??0)+1,createdAt:original?.createdAt??time,updatedAt:time,publishedAt:original?.publishedAt??(status==='published'?time:undefined)}
      await saveRecord(itemsCollection,saved.id,saved)
      return {ok:true}
    }
    if(!original)activityError('notFound',404)
    if(action==='transition') {
      if(user.role!=='admin')activityError('forbidden',403)
      if(original.version!==input.version)activityError('stale',409)
      const status=input.status
      const allowed:Record<ActivityStatus,ActivityStatus[]>={draft:['archived'],published:['completed','cancelled'],completed:['archived'],cancelled:['archived'],archived:[]}
      if(typeof status!=='string'||!allowed[original.status].includes(status as ActivityStatus))activityError('invalidTransition',409)
      if(status==='completed'&&Date.parse(activityEnd(original))>now)activityError('invalidTransition',409)
      await saveRecord(itemsCollection,original.id,{...original,status:status as ActivityStatus,version:original.version+1,updatedAt:time,archivedFrom:status==='archived'?original.status as Exclude<ActivityStatus,'archived'>:original.archivedFrom})
      return {ok:true}
    }
    if(action==='evaluate') {
      if(user.role!=='star')activityError('forbidden',403)
      if(original.status!=='completed')activityError('closed',409)
      const existing=all.find(item=>item.activityId===original.id&&item.starId===user.id)
      if(!existing||existing.status!=='confirmed')activityError('forbidden',403)
      if(existing.version!==input.version)activityError('stale',409)
      if(typeof input.rating!=='number'||!Number.isInteger(input.rating)||input.rating<1||input.rating>5)activityError('invalid')
      await saveRecord(registrationsCollection,existing.id,{...existing,rating:input.rating,updatedAt:time,version:existing.version+1})
      return {ok:true}
    }
    if(action==='request'||action==='withdraw') {
      if(user.role!=='star')activityError('forbidden',403)
      if(!activityOpen(original,now))activityError('closed',409)
      const existing=all.find(item=>item.activityId===original.id&&item.starId===user.id)
      if(action==='request') {
        if(existing&&['confirmed','pending'].includes(existing.status))activityError('stale',409)
        if(existing?.status==='declined')activityError('closed',409)
        const saved:ActivityRegistration={id:existing?.id??randomUUID(),activityId:original.id,starId:user.id,status:'pending',
          attendance:'unrecorded',requestedAt:time,updatedAt:time,version:(existing?.version??0)+1}
        await saveRecord(registrationsCollection,saved.id,saved)
        return {ok:true}
      }
      if(!existing||!['pending','confirmed'].includes(existing.status)||existing.version!==input.version)activityError('stale',409)
      await saveRecord(registrationsCollection,existing.id,{...existing,status:'withdrawn',updatedAt:time,version:existing.version+1})
      return {ok:true}
    }
    if(action==='registration'||action==='attendance') {
      if(user.role!=='admin')activityError('forbidden',403)
      const registrationId=expectedId(input.registrationId)
      const registration=all.find(item=>item.id===registrationId&&item.activityId===original.id)
      if(!registration)activityError('notFound',404)
      if(registration.version!==input.version)activityError('stale',409)
      if(action==='registration') {
        if(!activityOpen(original,now))activityError('closed',409)
        const status=input.status
        if(status!=='confirmed'&&status!=='declined')activityError('invalid')
        if(!['pending','confirmed','declined'].includes(registration.status)||registration.status===status)activityError('invalidTransition',409)
        if(status==='confirmed'&&all.filter(item=>item.activityId===original.id&&item.status==='confirmed').length>=original.capacity)
          activityError('capacity',409)
        const active=(await directoryUsers()).some(candidate=>candidate.id===registration.starId&&(candidate.role==='star'||candidate.roles?.includes('star')))
        if(status==='confirmed'&&!active)activityError('forbidden',403)
        await saveRecord(registrationsCollection,registration.id,{...registration,status,version:registration.version+1,updatedAt:time})
      } else {
        if(registration.status!=='confirmed'||!['published','completed'].includes(original.status)||Date.parse(original.startsAt)>now)activityError('invalidTransition',409)
        if(!attendanceStatuses.some(status=>status===input.attendance))activityError('invalid')
        await saveRecord(registrationsCollection,registration.id,{...registration,attendance:input.attendance,version:registration.version+1,updatedAt:time})
      }
      return {ok:true}
    }
    return activityError('invalid')
  })
}

// Call only from an authenticated, scoped institutional report transaction.
export async function activityReport(start:string,end:string) {
  const activities=(await records<Activity>(itemsCollection)).filter(item=>item.startsAt>=start&&item.startsAt<end&&Boolean(item.publishedAt))
  const registrations=await records<ActivityRegistration>(registrationsCollection)
  return activities.flatMap(activity=>{const status=activityReportingStatus(activity);return status?[{category:activity.category,status,startsAt:activity.startsAt,...activityTotals(activity,registrations)}]:[]})
}
