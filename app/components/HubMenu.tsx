'use client'

import {useEffect,useState} from 'react'
import type {LucideIcon} from 'lucide-react'
import {ChevronDown} from 'lucide-react'
import {uiLanguage,uiText} from '@/lib/ui-language'
import type {Role} from '@/lib/types'
import {hubNavGroups,type HubNavGroup} from '@/lib/navigation'

export type HubDestination={label:string;icon:LucideIcon;badge?:number}
function Group({group,items,section,onNavigate}:{group:HubNavGroup;items:HubDestination[];section:string;onNavigate:(section:string)=>void}){
 const active=group.sections.includes(section),en=uiLanguage()==='en'
 const [open,setOpen]=useState(!!group.defaultOpen||active)
 useEffect(()=>{if(active)setOpen(true)},[active,section])
 const contents=group.sections.flatMap(label=>{
  const item=items.find(candidate=>candidate.label===label)
  if(!item)return []
  const Icon=item.icon
  return [<button type="button" key={label} className={'nav-item '+(section===label?'active':'')} aria-current={section===label?'page':undefined} onClick={()=>onNavigate(label)}><Icon size={19} aria-hidden="true"/><span>{uiText(label==='Asistente'?'Ayuda':label)}</span>{!!item.badge&&<b className="sidebar-badge">{item.badge}</b>}</button>]
 })
 if(!contents.length)return null
 if(!group.collapse||!group.heading)return <div className="hub-nav-flat">{contents}</div>
 const notifications=items.filter(item=>group.sections.includes(item.label)).reduce((sum,item)=>sum+(item.badge||0),0)
 return <details className={'hub-nav-group'+(active?' current':'')} open={open} onToggle={event=>{setOpen(event.currentTarget.open)}}>
  <summary><span>{group.heading[en?1:0]}</span>{!!notifications&&!open&&<b className="sidebar-badge">{notifications}</b>}<ChevronDown size={16} aria-hidden="true"/></summary>
  <div className="hub-nav-children">{contents}</div>
 </details>
}
export default function HubMenu({destinations,role,section,reviewing,demoRecords,onNavigate,label}:{destinations:HubDestination[];role:Role;section:string;reviewing:boolean;demoRecords:boolean;onNavigate:(section:string)=>void;label:string}){
 const groups=hubNavGroups(role,{reviewing,demoRecords})
 return <nav className="hub-structured-nav" aria-label={label}>{groups.map(group=><Group key={group.id} group={group} items={destinations} section={section} onNavigate={onNavigate}/>)}</nav>
}
