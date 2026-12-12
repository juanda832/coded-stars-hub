import 'server-only'
import {query} from './database'
import {withHubReadStore} from './review-session'
import {assertAccountAccess} from './user-directory'
import {projectCollection,type CollaborativeProject} from './projects'
import {resourceCollection,type AcademicResource} from './resources'
import {curatedResources} from './resources-catalog'
import type {Opportunity} from './opportunities'
import type {Activity,ActivityRegistration} from './activities'
import type {User} from './types'
import {makeHomeContext} from './home-context'

// Same collection names used by the Academy and opportunities stores.
// One read of the needed collections in the current authorized workspace; no
// full module snapshots, directory rows or hidden payloads reach the browser.
const activities='academy_activities', registrations='academy_activity_registrations',opportunities='opportunities'
export function homeContextFor(user:User){
 return withHubReadStore(user,async()=>{
  await assertAccountAccess(user)
  if(user.role==='host')return {role:'host' as const}
  const wanted=[activities,registrations,projectCollection,...(user.role==='star'?[opportunities,resourceCollection]:[])]
  const rows=await query('SELECT collection,id,json FROM records WHERE collection IN ('+wanted.map(()=>'?').join(',')+') ORDER BY rowid',...wanted)
  const read=<T>(collection:string)=>rows.filter(row=>row.collection===collection).map(row=>JSON.parse(String(row.json)) as T)
  // Published overrides, including archived items, replace the curated defaults.
  const materials=new Map(curatedResources.map(item=>[item.id,item]))
  if(user.role==='star')for(const item of read<AcademicResource>(resourceCollection))materials.set(item.id,item)
  return makeHomeContext(user,{
   activities:read<Activity>(activities),
   registrations:read<ActivityRegistration>(registrations),
   projects:read<CollaborativeProject>(projectCollection),
   opportunities:read<Opportunity>(opportunities),
   resources:user.role==='star'?[...materials.values()]:[],
  })
 })
}
