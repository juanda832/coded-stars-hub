import { WorkflowError } from './workflow-error.ts'
import { opportunityLink } from './opportunities.ts'

export const resourceCategories = ['programming','ai','robotics','math','engineering','research','entrepreneurship','finance','leadership','communication','competitions','testimonies','tutorials'] as const
export const resourceLevels = ['beginner','intermediate','advanced','all'] as const
export const resourceTypes = ['course','guide','activity','video','reference'] as const
export const resourceLanguages = ['es','en','multiple','other'] as const
export const resourceOrigins = ['external','coded','hub'] as const
export const resourceCosts = ['free','optional','paid','unknown'] as const
export type ResourceStatus = 'draft'|'published'|'archived'
export type ResourceFields = {
 title:string; englishTitle:string; description:string; englishDescription:string
 organization:string; category:typeof resourceCategories[number]; level:typeof resourceLevels[number]
 type:typeof resourceTypes[number]; language:typeof resourceLanguages[number]
 origin:typeof resourceOrigins[number]; cost:typeof resourceCosts[number]; costNote:string; englishCostNote:string
 link:string; source:string; featured:boolean
}
export type AcademicResource = ResourceFields & {
 id:string; status:ResourceStatus; version:number; createdAt:string; updatedAt:string; publishedAt?:string
 editorNote?:string
 review?:{date:string; by:string; note:string}
}
export const resourceCollection = 'academic_resources'
export function resourceError(code:string,status=400):never { throw new WorkflowError(code,status) }
function text(value:unknown,length:number) {
 if (value===undefined || value===null) return ''
 if(typeof value!=='string'||value.length>length||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return resourceError('invalid')
 return value.trim()
}
function choose<T extends string>(value:unknown,list:readonly T[]):T {
 return list.find(x=>x===value) ?? resourceError('invalid')
}
const hubTutorials = ['/tutorials/overview.mp4','/tutorials/star.mp4','/tutorials/host.mp4','/tutorials/coordination.mp4','/#/preparacion']
function resourceLink(value:string,origin:ResourceFields['origin']) {
 if(!value)return ''
 if(origin==='hub') {
   if(!hubTutorials.includes(value))return resourceError('invalidLink')
   return value
 }
 return opportunityLink(value)
}
export function normalizeResource(input:Record<string,unknown>,publish:boolean) {
 const origin=choose(input.origin,resourceOrigins)
 const fields:ResourceFields={
   title:text(input.title,140),englishTitle:text(input.englishTitle,140),description:text(input.description,700),
   englishDescription:text(input.englishDescription,700),organization:text(input.organization,130),
   category:choose(input.category,resourceCategories),level:choose(input.level,resourceLevels),
   type:choose(input.type,resourceTypes),language:choose(input.language,resourceLanguages),origin,
   cost:choose(input.cost,resourceCosts),costNote:text(input.costNote,300),englishCostNote:text(input.englishCostNote,300),
   link:resourceLink(text(input.link,1200),origin),source:resourceLink(text(input.source,1200),origin),
   featured:input.featured===true,
 }
 if(fields.title.length<3)return resourceError('invalid')
 const note=text(input.reviewNote,600)
 if(publish){
  if(input.confirmed!==true||note.length<5)return resourceError('reviewNeeded')
  if(fields.organization.length<2||fields.description.length<10||!fields.link||!fields.source)return resourceError('invalid')
  if(['paid','optional'].includes(fields.cost)&&!fields.costNote)return resourceError('costNeeded')
  if(origin==='coded'){
    const official=(url:string)=>['codingeducation.us','codededucation.com'].some(domain=>new URL(url).hostname===domain||new URL(url).hostname.endsWith('.'+domain))
    if(!official(fields.source)||!official(fields.link))return resourceError('invalidLink')
  }
 }
 return {fields,note}
}
export function publicResource(item:AcademicResource):AcademicResource|undefined {
 if(item.status!=='published'||!item.review)return undefined
 const {review: _review,editorNote: _editorNote,...published}=item
 return published
}
export function orderedResources(items:AcademicResource[]) {
 return [...items].sort((a,b)=>Number(b.featured)-Number(a.featured)||b.updatedAt.localeCompare(a.updatedAt)||a.title.localeCompare(b.title))
}
