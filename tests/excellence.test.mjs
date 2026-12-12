import assert from 'node:assert/strict'
import test from 'node:test'
import {academySearchViews,hubNavGroups,readRoute,routeHash} from '../lib/navigation.ts'
import {rankHomeItems,makeHomeContext,normalizeHomeInterests} from '../lib/home-context.ts'
import {readHomePreference,preferenceScope} from '../lib/home-preferences.ts'
import {permittedReviewTour,reviewTourSteps,reviewTourPosition} from '../lib/review-tour.ts'
import {meetingForViewer,withoutAccessLink} from '../lib/meeting-visibility.ts'
import {matchesAcademySearch,activityListPriority,parseLocalMinute} from '../lib/academy-ui.ts'
import {pushDeadline} from '../lib/push-client.ts'

test('role-grouped navigation preserves legacy hashes and does not repeat routes',()=>{
 for(const role of ['admin','host','star']){
  const all=hubNavGroups(role,{demoRecords:true}).flatMap(g=>g.sections)
  assert.equal(all.length,new Set(all).size)
  for(const section of all)assert.equal(readRoute(routeHash(section),role).section,section)
 }
 assert.deepEqual(academySearchViews('host',true),['Recursos','Encuestas'])
 assert.ok(!academySearchViews('star',false).includes('Mentorías'))
 assert.ok(!hubNavGroups('admin',{reviewing:true}).flatMap(g=>g.sections).includes('Cuentas'))
})
test('home ranking prioritizes commitments, then voluntary interests, preserving options',()=>{
 const item=(key,kind,relation,category)=>({key,kind,title:key,englishTitle:'',category,relation})
 const items=[item('my','workshop','confirmed','communication'),item('project','project','joined','steam'),item('learn','resource','available','programming'),item('finance','resource','available','finance'),item('event','opportunity','available','steam')]
 assert.deepEqual(rankHomeItems(items,['technology']).map(i=>i.key),['my','project','learn','event'])
 assert.deepEqual(normalizeHomeInterests(['technology','age','technology','finance','steam']),['technology','steam'])
})
test('home summaries omit private links, identities and unapproved records',()=>{
 const ts='2026-12-13T12:00:00.000Z',now=Date.parse('2026-12-12T10:00:00.000Z')
 const data={activities:[
  {id:'a',title:'Public workshop',englishTitle:'',category:'robotics',status:'published',startsAt:ts,duration:45,capacity:2,location:'private',accessUrl:'https://example.com/private'},
  {id:'b',title:'DRAFT secret',englishTitle:'',category:'robotics',status:'draft',startsAt:ts,duration:45,capacity:2}
 ],registrations:[{activityId:'a',starId:'mine',status:'confirmed',attendance:'unrecorded'},{activityId:'a',starId:'peer',status:'confirmed',attendance:'unrecorded'}],projects:[],opportunities:[],resources:[]}
 const own=makeHomeContext({role:'star',id:'mine'},data,now)
 assert.equal(own.items.length,1);assert.equal(own.items[0].relation,'confirmed')
 assert.ok(!JSON.stringify(own).match(/private|peer|DRAFT secret/))
 assert.deepEqual(makeHomeContext({role:'star',id:'not-member'},data,now).items,[])
 assert.deepEqual(makeHomeContext({role:'host',id:'h'},data,now),{role:'host'})
 assert.equal(makeHomeContext({role:'admin',id:'a'},data,now).tasks.upcomingWorkshops,1)
})
test('preferences are explicit, bounded and scoped by reviewer and role',()=>{
 assert.notEqual(preferenceScope({id:'1',role:'star',reviewer:{id:'admin-1'}},'review'),preferenceScope({id:'1',role:'star',reviewer:{id:'admin-2'}},'review'))
 assert.notEqual(preferenceScope({id:'1',role:'star'},'beta'),preferenceScope({id:'1',role:'admin'},'beta'))
 assert.deepEqual(readHomePreference('{"interests":["technology","unknown"],"guide":"done","step":99}'),{interests:['technology'],guide:'done',step:10})
 assert.equal(readHomePreference('broken').guide,'new')
})
test('guided review routes are fixed and permitted only for their fictional role',()=>{
 assert.equal(permittedReviewTour('star','host'),undefined)
 assert.equal(permittedReviewTour('institutional','star'),undefined)
 assert.equal(permittedReviewTour('institutional','admin'),'institutional')
 for(const tour of ['star','institutional']){
  const role=tour==='star'?'star':'admin'
  const steps=reviewTourSteps(tour)
  for(const [i,s] of steps.entries()){
   const hash=routeHash(s.section,s.view)
   assert.equal(readRoute(hash,role).section,s.section);assert.equal(reviewTourPosition(tour,hash),i)
  }
 }
})
test('display projection strips the exact access link only from unauthorized viewers',()=>{
 const link='https://example.com/private'
 const meeting={id:'m',title:'Title '+link,schoolName:'School',description:link+' https://example.com/public',program:'Orlando',hostNote:'Join '+link,agenda:[link],joinUrl:link}
 assert.equal(meetingForViewer(meeting,true),meeting)
 const visible=meetingForViewer(meeting,false)
 assert.ok(!JSON.stringify(visible).includes(link))
 assert.ok(visible.description.includes('https://example.com/public'))
 assert.equal(withoutAccessLink('normal text',link),'normal text')
})
test('Academy searches accent insensitive, normal dates, and commitments ahead of archived',()=>{
 assert.equal(matchesAcademySearch('robotica tecnológia',['Robótica','Tecnología educativa']),true)
 assert.equal(matchesAcademySearch('unknown',['Robótica']),false)
 assert.ok(parseLocalMinute('2026-12-12T10:30'))
 assert.equal(parseLocalMinute('2026-02-30T10:30'),null)
 const now=Date.parse('2026-12-12T10:30:00Z'),s='2026-12-13T10:30:00Z'
 assert.ok(activityListPriority({status:'published',startsAt:s,own:{status:'confirmed'}},now)<activityListPriority({status:'archived',startsAt:s},now))
})
test('push deadline bounds stalled worker operations',async()=>{
 assert.equal(await pushDeadline(Promise.resolve(42),50),42)
 await assert.rejects(pushDeadline(new Promise(()=>{}),10),/push_timeout/)
})
