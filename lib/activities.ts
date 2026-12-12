import { opportunityLink } from './opportunities.ts'
import { zonedDateTime } from './time-zones.ts'
import { WorkflowError } from './workflow-error.ts'

export const activityCategories = ['ai','programming','robotics','finance','entrepreneurship','leadership','communication','presentation','academic','steam','international','other'] as const
export const activityModes = ['online','inPerson','hybrid'] as const
export const activityStatuses = ['draft','published','completed','cancelled','archived'] as const
export const activityRegistrationStatuses = ['pending','confirmed','withdrawn','declined'] as const
export const attendanceStatuses = ['unrecorded','present','absent'] as const
export type ActivityStatus = typeof activityStatuses[number]
export type ActivityRegistrationStatus = typeof activityRegistrationStatuses[number]
export type AttendanceStatus = typeof attendanceStatuses[number]
export type ActivityMaterial = {label:string;url:string}
export type Activity = {
  id:string; title:string; englishTitle:string; description:string; englishDescription:string; requirements:string;
  category:typeof activityCategories[number]; mode:typeof activityModes[number]; instructor:string; location:string;
  startsAt:string; zone:string; duration:number; capacity:number; accessUrl:string; materials:ActivityMaterial[];
  status:ActivityStatus; version:number; createdAt:string; updatedAt:string; publishedAt?:string; archivedFrom?:Exclude<ActivityStatus,'archived'>;
}
export type ActivityRegistration = {
  id:string; activityId:string; starId:string; status:ActivityRegistrationStatus; attendance:AttendanceStatus;
  requestedAt:string; updatedAt:string; version:number; rating?:number;
}
export type ActivityView = Activity & { confirmedCount:number; own?:ActivityRegistration; registrations?:ActivityRegistration[]; evaluationCount?:number; ratingSum?:number }
export type ActivityIssue = 'invalid'|'invalidDate'|'invalidLink'|'forbidden'|'notFound'|'stale'|'unavailable'|'capacity'|'closed'|'invalidTransition'|'noSession'
export function activityError(issue:ActivityIssue, status=400):never { throw new WorkflowError(issue,status) }
function str(input:unknown,max:number,required=false):string {
  if (input===undefined || input===null) {if(!required)return '';return activityError('invalid')}
  if(typeof input!=='string'||input.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input))return activityError('invalid')
  const val=input.trim();if(required&&!val)return activityError('invalid');return val
}
function pick<T extends string>(value:unknown, choices:readonly T[]):T {
  const found=choices.find(item=>item===value);return found??activityError('invalid')
}
function boundedInt(value:unknown,min:number,max:number) {
  if(typeof value!=='number'||!Number.isInteger(value)||value<min||value>max)return activityError('invalid')
  return value
}
function link(value:unknown) {
  try{return opportunityLink(str(value,1500))}
  catch{return activityError('invalidLink')}
}
export function expectedId(value:unknown) {
  if(typeof value!=='string'||!/^[-a-f0-9]{36}$/.test(value))return activityError('invalid')
  return value
}
export function activityEnd(activity:Pick<Activity,'startsAt'|'duration'>) {
  return new Date(Date.parse(activity.startsAt)+activity.duration*60000).toISOString()
}
export function activityOpen(activity:Pick<Activity,'status'|'startsAt'>, now=Date.now()) {
  return activity.status==='published' && Date.parse(activity.startsAt)>now
}
export function validateActivity(input:Record<string,unknown>,published:boolean,now=Date.now()):Omit<Activity,'id'|'status'|'version'|'createdAt'|'updatedAt'|'publishedAt'|'archivedFrom'> {
  const title=str(input.title,120,true), description=str(input.description,1800,published)
  const zone=str(input.zone,80,true), date=str(input.localStart,16,true), duration=boundedInt(input.duration,15,720)
  const capacity=boundedInt(input.capacity,1,500)
  let startsAt=''
  try { startsAt=zonedDateTime(date,zone) } catch { return activityError('invalidDate') }
  if (published && (!Number.isFinite(Date.parse(startsAt)) || Date.parse(startsAt)+duration*60000<=now))return activityError('invalidDate')
  const instructor=str(input.instructor,120,published)
  const raw=input.materials
  if(raw!==undefined&&(!Array.isArray(raw)||raw.length>12))return activityError('invalid')
  const materials=(raw as unknown[]|undefined ?? []).map(item=>{
    if(!item||typeof item!=='object'||Array.isArray(item))return activityError('invalid')
    const record=item as Record<string,unknown>,label=str(record.label,100,true),url=link(record.url)
    if(!url) return activityError('invalidLink')
    return {label,url}
  })
  return {title,englishTitle:str(input.englishTitle,120),description,englishDescription:str(input.englishDescription,1800),
    requirements:str(input.requirements,800),category:pick(input.category,activityCategories),mode:pick(input.mode,activityModes),
    instructor,location:str(input.location,150),startsAt,zone,duration,capacity,accessUrl:link(input.accessUrl),materials}
}
export function viewActivity(activity:Activity, registrations:ActivityRegistration[],user:{id:string;role:string}):ActivityView|undefined {
  const related=registrations.filter(item=>item.activityId===activity.id)
  const confirmedCount=related.filter(item=>item.status==='confirmed').length
  if(user.role==='admin'){
    const {evaluationCount,ratingSum}=activityTotals(activity,related)
    return {...activity,confirmedCount,registrations:related.map(({rating:_rating,...registration})=>registration),evaluationCount,...(evaluationCount>=3?{ratingSum}:{})}
  }
  if(user.role!=='star')return undefined
  const own=related.find(item=>item.starId===user.id)
  if(activity.status==='draft'||(activity.status==='archived'&&!own))return undefined
  const entitled=user.role==='star'&&own?.status==='confirmed'&&activity.status!=='cancelled'&&activity.archivedFrom!=='cancelled'
  return {...activity,confirmedCount,own,
    location:entitled?activity.location:'',
    accessUrl:entitled&&activity.status==='published'?activity.accessUrl:'',
    materials:entitled?activity.materials:[]}
}
export function activityReportingStatus(activity:Pick<Activity,'status'|'publishedAt'|'archivedFrom'>):ActivityStatus|undefined {
  if(activity.status==='draft'||!activity.publishedAt)return undefined
  return activity.status==='archived'?activity.archivedFrom:activity.status
}
export function activityTotals(activity:Activity, registrations:ActivityRegistration[]) {
  const related=registrations.filter(item=>item.activityId===activity.id)
  const confirmed=related.filter(item=>item.status==='confirmed')
  return {requests:related.length,pending:related.filter(item=>item.status==='pending').length,confirmed:confirmed.length,
    withdrawn:related.filter(item=>item.status==='withdrawn').length,declined:related.filter(item=>item.status==='declined').length,
    attended:confirmed.filter(item=>item.attendance==='present').length,absent:confirmed.filter(item=>item.attendance==='absent').length,
    unrecorded:confirmed.filter(item=>item.attendance==='unrecorded').length,
    evaluationCount:confirmed.filter(item=>Number.isInteger(item.rating)&&item.rating!>=1&&item.rating!<=5).length,
    ratingSum:confirmed.reduce((sum,item)=>sum+(Number.isInteger(item.rating)&&item.rating!>=1&&item.rating!<=5?item.rating!:0),0)}
}
