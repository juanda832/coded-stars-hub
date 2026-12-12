/** Test completion, reports and rating on a disposable local QA DB only. */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { activitiesFor, activityReport, changeActivity } from '../lib/activities-store'
import { withHubStore } from '../lib/review-session'
import { records, saveRecord } from '../lib/store'
import { users } from '../lib/user-directory'
import type { Activity } from '../lib/activities'

if(process.env.DATABASE_URL||!process.env.CODED_DEMO_DB?.includes('/activities-storage-qa-'))throw new Error('Use a disposable local activities-storage-qa- SQLite file')
const admin=users.find(user=>user.id==='admin-isa')!,star=users.find(user=>user.id==='star-1')!,other=users.find(user=>user.id==='star-2')!
let checks=0
function check(fn:()=>void){fn();checks++}
async function rejects(fn:()=>Promise<unknown>,status:number){await assert.rejects(fn,(error:any)=>error.status===status);checks++}
async function main(){
 const now=Date.now(),title='Fixture workshop '+randomUUID(),localStart=new Date(now+86400000).toISOString().slice(0,16)
 const form={action:'save',title,description:'Fictional QA workshop',category:'robotics',mode:'online',instructor:'Fictional facilitator',localStart,zone:'UTC',duration:30,capacity:3,status:'published'}
 await changeActivity(admin,form)
 const seed=(await activitiesFor(admin)).items.find(item=>item.title===title)!
 await changeActivity(star,{action:'request',id:seed.id})
 const pending=(await activitiesFor(star)).items.find(item=>item.id===seed.id)!.own!
 await changeActivity(admin,{action:'registration',id:seed.id,registrationId:pending.id,status:'confirmed',version:pending.version})
 const confirmed=(await activitiesFor(star)).items.find(item=>item.id===seed.id)!.own!
 await rejects(()=>changeActivity(star,{action:'evaluate',id:seed.id,version:confirmed.version,rating:5}),409)
 await rejects(()=>changeActivity(admin,{action:'transition',id:seed.id,status:'completed',version:seed.version}),409)
 // Advance a test-only fixture's schedule into the past. No production record or external database.
 await withHubStore(admin,async()=>{
   const record=(await records<Activity>('academy_activities')).find(item=>item.id===seed.id)!
   await saveRecord('academy_activities',seed.id,{...record,startsAt:new Date(now-3600000).toISOString()})
 })
 await changeActivity(admin,{action:'attendance',id:seed.id,registrationId:confirmed.id,version:confirmed.version,attendance:'present'})
 await changeActivity(admin,{action:'transition',id:seed.id,status:'completed',version:seed.version})
 const done=(await activitiesFor(star)).items.find(item=>item.id===seed.id)!
 check(()=>assert.equal(done.status,'completed'))
 check(()=>assert.equal(done.own!.attendance,'present'))
 await rejects(()=>changeActivity(other,{action:'evaluate',id:seed.id,version:done.own!.version,rating:4}),403)
 await rejects(()=>changeActivity(admin,{action:'evaluate',id:seed.id,version:done.own!.version,rating:4}),403)
 await rejects(()=>changeActivity(star,{action:'evaluate',id:seed.id,version:done.own!.version,rating:6}),400)
 await changeActivity(star,{action:'evaluate',id:seed.id,version:done.own!.version,rating:4})
 await rejects(()=>changeActivity(star,{action:'evaluate',id:seed.id,version:done.own!.version,rating:5}),409)
 const own=(await activitiesFor(star)).items.find(item=>item.id===seed.id)!
 check(()=>assert.equal(own.own!.rating,4))
 const coordination=(await activitiesFor(admin)).items.find(item=>item.id===seed.id)!
 check(()=>assert.equal('rating' in coordination.registrations![0],false))
 check(()=>assert.equal(coordination.evaluationCount,1))
 check(()=>assert.equal('ratingSum' in coordination,false))
 await changeActivity(admin,{action:'transition',id:seed.id,status:'archived',version:done.version})
 const archive=(await activitiesFor(star)).items.find(item=>item.id===seed.id)!
 check(()=>assert.equal(archive.archivedFrom,'completed'))
 check(()=>assert.equal(archive.own!.rating,4))
 await changeActivity(admin,{...form,title:'Archived draft '+randomUUID(),status:'draft',localStart:new Date(now-3600000).toISOString().slice(0,16)})
 const draft=(await activitiesFor(admin)).items.find(item=>item.status==='draft'&&item.title.startsWith('Archived draft'))!
 await changeActivity(admin,{action:'transition',id:draft.id,status:'archived',version:draft.version})
 const report=await withHubStore(admin,()=>activityReport(new Date(now-7200000).toISOString(),new Date(now+7200000).toISOString()))
 check(()=>assert.equal(report.length,1))
 check(()=>assert.equal(report[0].status,'completed'))
 check(()=>assert.equal(report[0].attended,1))
 check(()=>assert.equal(report[0].evaluationCount,1))
 check(()=>assert.equal(report[0].ratingSum,4))
 console.log(checks+' checks passed for completion, private feedback, archival and actual aggregate reporting (isolated SQLite).')
}
main().catch(error=>{console.error(error);process.exitCode=1})
