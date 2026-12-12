import {normalizeHomeInterests,type HomeInterest} from './home-context.ts'
import type {Role} from './types.ts'

export type HomePreference = {interests:HomeInterest[];guide:'new'|'open'|'skipped'|'done';step:number}
export const defaultHomePreference:HomePreference={interests:[],guide:'new',step:0}
export function preferenceScope(user:{id:string;role:Role;reviewer?:{id:string}},workspace?:string){
 return JSON.stringify([workspace||'beta',user.id,user.role,user.reviewer?.id||''])
}
export function readHomePreference(raw:string|null):HomePreference{
 try{
  const value=raw?JSON.parse(raw):{}
  return {interests:normalizeHomeInterests(value.interests),guide:['new','open','skipped','done'].includes(value.guide)?value.guide:'new',
   step:typeof value.step==='number'&&Number.isInteger(value.step)?Math.max(0,Math.min(10,value.step)):0}
 }catch{return {...defaultHomePreference}}
}
