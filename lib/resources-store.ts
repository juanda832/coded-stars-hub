import 'server-only'
import { randomUUID } from 'node:crypto'
import { records, saveRecord } from './store'
import { withHubStore } from './review-session'
import { assertAccountAccess } from './user-directory'
import type { User } from './types'
import { curatedResources } from './resources-catalog'
import { normalizeResource, orderedResources, publicResource, resourceCollection, resourceError, type AcademicResource } from './resources'

async function allResources(){
 const persisted=await records<AcademicResource>(resourceCollection)
 const items=new Map(curatedResources.map(item=>[item.id,item]))
 persisted.forEach(item=>items.set(item.id,item))
 return orderedResources([...items.values()])
}
type Favorite={id:string; owner:string; resourceId:string; active:boolean}
const favoritesCollection="academic_resource_favorites"
export async function visibleResources(user:User){
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  const items=await allResources()
  const visible=user.role==='admin'?items:items.flatMap(item=>publicResource(item) ?? [])
  const favorites=(await records<Favorite>(favoritesCollection)).filter(entry=>entry.owner===user.id && entry.active && visible.some(item=>item.id===entry.resourceId && item.status==='published')).map(entry=>entry.resourceId)
  return {items:visible,favorites}
 })
}
export async function saveResource(user:User,input:Record<string,unknown>){
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  if(user.role!=='admin')return resourceError('forbidden',403)
  const items=await allResources()
  const old=typeof input.id==='string'?items.find(item=>item.id===input.id):undefined
  if(input.id&&!old)return resourceError('notFound',404)
  if(old&&old.version!==input.version)return resourceError('stale',409)
  let item:AcademicResource
  const now=new Date().toISOString()
  if(input.action==='archive'){
   if(!old)return resourceError('notFound',404)
   if(old.status==='archived')return old
   item={...old,status:'archived',version:old.version+1,updatedAt:now}
  } else {
   if(input.action!=='save'||!['draft','published'].includes(String(input.status)))return resourceError('invalid')
   const publishing=input.status==='published'
   const {fields,note}=normalizeResource(input,publishing)
   if(items.some(entry=>entry.id!==old?.id&&entry.status!=='archived'&&entry.link&&entry.link===fields.link))return resourceError('duplicate',409)
   item={...fields,id:old?.id??randomUUID(),version:(old?.version??0)+1,createdAt:old?.createdAt??now,updatedAt:now,status:publishing?'published':'draft',editorNote:note,
     ...(publishing?{review:{date:now,by:user.id,note},publishedAt:old?.publishedAt??now}:old?.publishedAt?{publishedAt:old.publishedAt}:{})}
  }
  await saveRecord(resourceCollection,item.id,item)
  return item
 })
}
// Query inside an authorized admin withHubStore transaction.
export async function resourceMetrics(from:string,to:string){
 const items=await allResources()
 return {available:items.filter(item=>item.status==='published'&&item.review).length,
  publishedInPeriod:items.filter(item=>item.publishedAt&&item.publishedAt>=from&&item.publishedAt<to).length}
}

export async function favoriteResource(user:User,input:Record<string,unknown>){
 return withHubStore(user,async()=>{
  await assertAccountAccess(user)
  if(typeof input.id!=='string'||typeof input.active!=='boolean')return resourceError('invalid')
  const item=(await allResources()).find(entry=>entry.id===input.id)
  if(!item||!publicResource(item))return resourceError('notFound',404)
  const favorite:Favorite={id:user.id+':'+item.id,owner:user.id,resourceId:item.id,active:input.active}
  await saveRecord(favoritesCollection,favorite.id,favorite)
  return {id:item.id,active:favorite.active}
 })
}
