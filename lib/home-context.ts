import type {Activity, ActivityRegistration} from './activities.ts'
import type {CollaborativeProject} from './projects.ts'
import {publicOpportunity, type Opportunity} from './opportunities.ts'
import {publicResource, type AcademicResource} from './resources.ts'
import type {Role} from './types.ts'

export const homeInterests = ['technology','steam','leadership','entrepreneurship','international','communication'] as const
export type HomeInterest = typeof homeInterests[number]
type HomeKind = 'workshop'|'project'|'opportunity'|'resource'
type Relation = 'confirmed'|'pending'|'joined'|'available'
export type HomeItem = {key:string; kind:HomeKind; title:string; englishTitle:string; category:string; relation:Relation; startsAt?:string; dueDate?:string; featured?:boolean}
export type AcademyTasks = {upcomingWorkshops:number; workshopRequests:number; attendancePending:number; projectRequests:number; deliveriesPending:number; nextWorkshop?:{title:string;englishTitle:string;startsAt:string}}
export type HomeContext = {role:'star';items:HomeItem[]}|{role:'admin';tasks:AcademyTasks}|{role:'host'}
type HomeRecords={activities:Activity[];registrations:ActivityRegistration[];projects:CollaborativeProject[];opportunities:Opportunity[];resources:AcademicResource[]}

const interestCategories:Record<HomeInterest, readonly string[]>={
 technology:['ai','programming','computerScience','robotics','web'],
 steam:['steam','robotics','engineering','math','research','competition','competitions','sustainability'],
 leadership:['leadership','volunteering','mentorship','education'],
 entrepreneurship:['entrepreneurship','finance'],
 international:['international'],
 communication:['communication','presentation','testimonies','tutorials','leadership'],
}
export function normalizeHomeInterests(value:unknown):HomeInterest[] {
 if(!Array.isArray(value))return []
 return homeInterests.filter(choice=>value.includes(choice))
}
export function matchesHomeInterests(item:HomeItem,chosen:readonly HomeInterest[]){
 return chosen.some(interest=>interestCategories[interest].includes(item.category))
}
const relationPriority:Record<Relation,number>={confirmed:0,joined:1,pending:2,available:3}
const kindPriority:Record<HomeKind,number>={workshop:0,project:1,opportunity:2,resource:3}
export function compareHomeItems(a:HomeItem,b:HomeItem,interests:readonly HomeInterest[]){
 return relationPriority[a.relation]-relationPriority[b.relation] ||
  Number(matchesHomeInterests(b,interests))-Number(matchesHomeInterests(a,interests)) ||
  kindPriority[a.kind]-kindPriority[b.kind] ||
  Number(!!b.featured)-Number(!!a.featured) ||
  (a.startsAt||a.dueDate||'9999').localeCompare(b.startsAt||b.dueDate||'9999') ||
  a.title.localeCompare(b.title) || a.key.localeCompare(b.key)
}
/** Prioritize verified commitments over discovery; preserve variety when slots remain. */
export function rankHomeItems(items:readonly HomeItem[],interests:readonly HomeInterest[],limit=4){
 const sorted=[...items].sort((a,b)=>compareHomeItems(a,b,interests))
 const selected=sorted.filter(item=>item.relation!=='available').slice(0,limit)
 const available=sorted.filter(item=>item.relation==='available')
 const seenKinds=new Set(selected.map(item=>item.kind))
 for(const item of available){
  if(selected.length>=limit)break
  if(!seenKinds.has(item.kind)){selected.push(item);seenKinds.add(item.kind)}
 }
 for(const item of available) {
  if(selected.length>=limit)break
  if(!selected.includes(item))selected.push(item)
 }
 return selected
}
function summary(kind:HomeKind, item:{id:string;title:string;englishTitle:string;category:string}, relation:Relation, extra:Partial<HomeItem>={}):HomeItem {
 // Projection deliberately excludes links, contacts, other members, notes and materials.
 return {key:kind+':'+item.id,kind,title:item.title,englishTitle:item.englishTitle,category:item.category,relation,...extra}
}
/** A bounded set of choice summaries; keeps up to one leading item per kind/category,
 * plus personal commitments (up to 12). Complete records stay behind module APIs. */
export function boundedHomeItems(items:HomeItem[]){
 const sorted=items.sort((a,b)=>compareHomeItems(a,b,[]))
 const personal=sorted.filter(item=>item.relation!=='available').slice(0,12)
 const categories=new Set<string>()
 const general=sorted.filter(item=>{
  if(item.relation!=='available')return false
  const group=item.kind+':'+item.category
  if(categories.has(group))return false
  categories.add(group);return true
 }).slice(0,60)
 return [...personal,...general]
}
export function makeHomeContext(user:{id:string;role:Role},records:HomeRecords,now=Date.now()):HomeContext {
 if(user.role==='host')return {role:'host'}
 const {activities,registrations,projects,opportunities,resources}=records
 const published=activities.filter(item=>item.status==='published')
 const upcoming=published.filter(item=>Date.parse(item.startsAt)>now).sort((a,b)=>a.startsAt.localeCompare(b.startsAt))
 if(user.role==='admin'){
  const liveProjects=projects.filter(item=>item.status==='active'||item.status==='open')
  const applications=new Set(upcoming.map(item=>item.id))
  const attendance=new Set(activities.filter(item=>(item.status==='published'||item.status==='completed')&&Date.parse(item.startsAt)+item.duration*60000<=now).map(item=>item.id))
  const next=upcoming[0]
  return {role:'admin',tasks:{
   upcomingWorkshops:upcoming.length,
   workshopRequests:registrations.filter(r=>r.status==='pending'&&applications.has(r.activityId)).length,
   attendancePending:registrations.filter(r=>r.status==='confirmed'&&r.attendance==='unrecorded'&&attendance.has(r.activityId)).length,
   projectRequests:liveProjects.reduce((sum,item)=>sum+item.interests.filter(i=>i.status==='pending').length,0),
   deliveriesPending:projects.filter(item=>item.status==='active'||item.status==='completed').reduce((sum,item)=>sum+item.deliveries.filter(d=>d.status==='submitted').length,0),
   ...(next?{nextWorkshop:{title:next.title,englishTitle:next.englishTitle,startsAt:next.startsAt}}:{})
  }}
 }
 const items:HomeItem[]=[]
 for(const item of published){
  const startsAt=Date.parse(item.startsAt)
  if(!Number.isFinite(startsAt))continue
  const mine=registrations.find(r=>r.activityId===item.id&&r.starId===user.id)
  if(mine?.status==='confirmed'&&startsAt+item.duration*60000>now)items.push(summary('workshop',item,'confirmed',{startsAt:item.startsAt}))
  else if(startsAt>now&&mine?.status==='pending')items.push(summary('workshop',item,'pending',{startsAt:item.startsAt}))
  else if(startsAt>now&&mine?.status!=='declined'&&registrations.filter(r=>r.activityId===item.id&&r.status==='confirmed').length<item.capacity)
   items.push(summary('workshop',item,'available',{startsAt:item.startsAt}))
 }
 for(const item of projects.filter(p=>p.status==='open'||p.status==='active')){
  const relation=item.members.some(m=>m.memberId===user.id)?'joined':item.interests.some(i=>i.memberId===user.id&&i.status==='pending')?'pending':'available'
  items.push(summary('project',item,relation,{dueDate:item.dueDate||undefined}))
 }
 for(const record of opportunities){
  const item=publicOpportunity(record,new Date(now))
  if(item?.status==='published')items.push(summary('opportunity',item,'available',{dueDate:item.deadline||undefined,featured:item.featured}))
 }
 for(const record of resources){
  const item=publicResource(record)
  if(item)items.push(summary('resource',item,'available',{featured:item.featured}))
 }
 return {role:'star',items:boundedHomeItems(items)}
}
