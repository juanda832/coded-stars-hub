import {uiText} from './ui-language.ts'

export function programName(program:string) {
  return !program?uiText('Sin programa indicado'):program==='London'?uiText('Europa · Londres'):program==='Tokyo'?uiText('Tokio'):program
}

export function programValue(value:string) {
 const normalized=value.trim().toLocaleLowerCase('es')
 return ['europa','europa · londres','londres','london'].includes(normalized)?'London':['tokio','tokyo'].includes(normalized)?'Tokyo':normalized==='orlando'?'Orlando':value.trim()
}
