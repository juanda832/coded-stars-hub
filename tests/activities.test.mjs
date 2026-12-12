import test from 'node:test'
import assert from 'node:assert/strict'
import { validateActivity,activityEnd,activityOpen,activityTotals,viewActivity,activityReportingStatus } from '../lib/activities.ts'
const now=Date.parse('2034-10-01T12:00:00.000Z')
const fields={title:'Workshop fixture',description:'Fictional workshop',instructor:'Demo facilitator',location:'Fixture private location',category:'robotics',mode:'online',localStart:'2034-10-02T09:00',zone:'America/New_York',duration:60,capacity:2,accessUrl:'https://example.com/join',requirements:'None',materials:[{label:'Material',url:'https://example.com/private'}]}
const make=(change={},published=true)=>validateActivity({...fields,...change},published,now)
const activity=(change={})=>({...make(),id:'fixture',status:'published',version:1,createdAt:new Date(now).toISOString(),updatedAt:new Date(now).toISOString(),...change})
const reg=(starId,status='confirmed',attendance='unrecorded')=>({id:starId,activityId:'fixture',starId,status,attendance,version:1,requestedAt:new Date(now).toISOString(),updatedAt:new Date(now).toISOString()})
test('workshops use actual Orlando offset and reject ambiguous DST dates and invalid bounds',()=>{
 assert.equal(make().startsAt,'2034-10-02T13:00:00.000Z')
 assert.equal(make({localStart:'2034-12-02T09:00'}).startsAt,'2034-12-02T14:00:00.000Z')
 for(const change of [{localStart:'2035-03-11T02:30'},{localStart:'2034-11-05T01:30'},{zone:'Mars/Olympus'},{localStart:'2034-10-01T01:00'}])
   assert.throws(()=>make(change),{message:'invalidDate'})
 for(const val of [0,-2,1.5,'20',501])assert.throws(()=>make({capacity:val}),{message:'invalid'})
 assert.throws(()=>make({duration:1}),{message:'invalid'})
 assert.throws(()=>make({instructor:''}),{message:'invalid'})
 assert.equal(make({description:'',instructor:''},false).title,'Workshop fixture')
})
test('only HTTPS public links are accepted, including workshop material links',()=>{
 for(const url of ['http://example.com','javascript:alert(1)','https://localhost/','https://127.0.0.1','https://user:pass@example.com/','https://a.invalid/']){
   assert.throws(()=>make({accessUrl:url}),{message:'invalidLink'})
   assert.throws(()=>make({materials:[{label:'Course',url}]}),{message:'invalidLink'})
 }
 assert.equal(make({accessUrl:'https://example.com/detail'}).accessUrl,'https://example.com/detail')
 assert.throws(()=>make({materials:[null]}),{message:'invalid'})
})
test('public activity view reveals access and materials only to confirmed participant; cancellation/archival cannot restore a revoked link',()=>{
 const regs=[reg('studentA'),reg('studentB','pending'),reg('studentC','withdrawn')]
 const star=id=>({id,role:'star'})
 const row=activity()
 const own=viewActivity(row,regs,star('studentA'))
 assert.equal(own.accessUrl,fields.accessUrl);assert.equal(own.location,fields.location);assert.equal(own.materials.length,1);assert(!('registrations' in own))
 assert.deepEqual(own.own,regs[0]);assert.equal(own.confirmedCount,1)
 for(const id of ['studentB','studentC','studentOther']){
   const seen=viewActivity(row,regs,star(id))
   assert.equal(seen.accessUrl,'');assert.equal(seen.location,'');assert.deepEqual(seen.materials,[]);assert(!JSON.stringify(seen).includes('studentA'))
 }
 assert.equal(viewActivity({...row,status:'draft'},regs,star('studentA')),undefined)
 assert.equal(viewActivity(row,regs,{id:'host',role:'host'}),undefined)
 assert.equal(viewActivity({...row,status:'archived'},regs,star('unknown')),undefined)
 for(const change of [{status:'cancelled'},{status:'archived',archivedFrom:'cancelled'}]){
   const cancelled=viewActivity({...row,...change},regs,star('studentA'));assert.equal(cancelled.accessUrl,'');assert.deepEqual(cancelled.materials,[])
 }
 const complete=viewActivity({...row,status:'completed'},regs,star('studentA'));assert.equal(complete.accessUrl,'');assert.equal(complete.materials.length,1)
 assert.equal(viewActivity(row,regs,{id:'staff',role:'admin'}).registrations.length,3)
})
test('activity counts are based on actual enrollment and attendance state with no assumed participation',()=>{
 const row=activity(),regs=[reg('studentA','confirmed','present'),reg('studentB','confirmed','absent'),reg('studentC','pending'),reg('studentD','withdrawn'),reg('studentE','confirmed'),reg('studentF','declined')]
 assert.deepEqual(activityTotals(row,regs),{requests:6,pending:1,confirmed:3,withdrawn:1,declined:1,attended:1,absent:1,unrecorded:1,evaluationCount:0,ratingSum:0})
 assert.equal(activityEnd(row),'2034-10-02T14:00:00.000Z')
 assert(activityOpen(row,now));assert(!activityOpen(row,Date.parse(row.startsAt)));assert(!activityOpen({...row,status:'cancelled'},now))
})

test('archival preserves final state for institutional reports without counting drafts',()=>{
 const row=activity({publishedAt:fields.localStart})
 assert.equal(activityReportingStatus(row),'published')
 assert.equal(activityReportingStatus({...row,status:'archived',archivedFrom:'completed'}),'completed')
 assert.equal(activityReportingStatus({...row,status:'archived',archivedFrom:'cancelled'}),'cancelled')
 assert.equal(activityReportingStatus({...row,status:'archived',publishedAt:undefined,archivedFrom:'draft'}),undefined)
})

test('feedback is private and averages are suppressed for less than three ratings',()=>{
 const row=activity(),one={...reg('studentA'),rating:4}
 const admin={id:'staff',role:'admin'},student={id:'studentA',role:'star'}
 assert.equal(viewActivity(row,[one],student).own.rating,4)
 const privateView=viewActivity(row,[one],admin)
 assert.equal(privateView.evaluationCount,1);assert(!('ratingSum' in privateView));assert(!('rating' in privateView.registrations[0]))
 const enough=[one,{...reg('studentB'),rating:2},{...reg('studentC'),rating:3}]
 assert.equal(viewActivity(row,enough,admin).ratingSum,9);assert.equal(activityTotals(row,enough).evaluationCount,3)
})
