import { WorkflowError } from './workflow-error.ts'

export const generationStatuses=['active','archived'] as const
export const membershipStatuses=['active','alumni','inactive'] as const
export const membershipSources=['declared','verified'] as const
export type GenerationStatus=typeof generationStatuses[number]
export type MembershipStatus=typeof membershipStatuses[number]
export type MembershipSource=typeof membershipSources[number]
export type Generation={
  id:string; title:string; englishTitle:string; edition:string; description:string; englishDescription:string; program:string;
  status:GenerationStatus; version:number; createdAt:string; updatedAt:string; archivedAt?:string;
}
export type MembershipHistory={at:string;status:MembershipStatus;source:MembershipSource;programs:string[];responsibility:string}
export type GenerationMember={
  id:string; generationId:string; starId:string; status:MembershipStatus; source:MembershipSource;
  programs:string[]; responsibility:string; verification:string; joinedAt:string; updatedAt:string; version:number; history:MembershipHistory[];
}
export type GenerationMembershipView=Omit<GenerationMember,'verification'>&{verification?:string}
export type HubJourney={confirmedJdps:number;attendedActivities:number;jdps:{title:string;startsAt:string}[];activities:{title:string;englishTitle:string;startsAt:string}[]}
export type GenerationView=Generation&{members?:GenerationMembershipView[];own?:GenerationMembershipView}
export type GenerationIssue='invalid'|'forbidden'|'notFound'|'stale'|'noSession'|'unavailable'|'verificationNeeded'|'closed'
export function generationError(issue:GenerationIssue,status=400):never{throw new WorkflowError(issue,status)}
function field(value:unknown,max:number,required=false):string{
  if(value==null){if(!required)return '';return generationError('invalid')}
  if(typeof value!=='string'||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))
    return generationError('invalid')
  const trimmed=value.trim();if(required&&!trimmed)return generationError('invalid');return trimmed
}
function choice<T extends string>(value:unknown,options:readonly T[]):T{
  return options.find(item=>item===value)??generationError('invalid')
}
export function generationId(value:unknown){
  if(typeof value!=='string'||!/^[-a-f0-9]{36}$/.test(value))return generationError('invalid')
  return value
}
export function validateGeneration(input:Record<string,unknown>):Omit<Generation,'id'|'status'|'version'|'createdAt'|'updatedAt'|'archivedAt'>{
  return {title:field(input.title,120,true),englishTitle:field(input.englishTitle,120),edition:field(input.edition,70),program:field(input.program,120),
    description:field(input.description,1200),englishDescription:field(input.englishDescription,1200)}
}
export function validateMembership(input:Record<string,unknown>){
  const status=choice(input.status,membershipStatuses),source=choice(input.source,membershipSources)
  if(!Array.isArray(input.programs)||input.programs.length>12)generationError('invalid')
  const programs=[...new Set(input.programs.map(item=>field(item,100,true)))]
  const responsibility=field(input.responsibility,300),verification=field(input.verification,600)
  if(source==='verified'&&(input.verified!==true||verification.length<8))return generationError('verificationNeeded')
  return {status,source,programs,responsibility,verification:source==='verified'?verification:''}
}
export function generationView(group:Generation,members:GenerationMember[],user:{id:string;role:string}):GenerationView|undefined{
  const related=members.filter(item=>item.generationId===group.id)
  if(user.role==='admin')return {...group,members:related}
  const record=related.find(member=>member.starId===user.id)
  if(!record||user.role!=='star')return undefined
  const {verification:_verification,...own}=record
  return {...group,own}
}
