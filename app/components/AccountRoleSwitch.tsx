'use client'
import {workspaceFetch} from '@/lib/workspace-fetch'
import { systemMessage, uiText } from '@/lib/ui-language'
import {useState} from 'react'
import {ArrowLeftRight} from 'lucide-react'
import type {User} from '@/lib/types'
export default function AccountRoleSwitch({user,disabled}:{user:User;disabled:boolean}){
 const [changing,setChanging]=useState(false),[error,setError]=useState('')
 if(user.reviewer||!user.roles?.includes('admin')||!user.roles.includes('star'))return null
 const star=user.role==='star',next=star?'admin':'star'
 async function change(){
  if(changing||disabled)return
  setChanging(true);setError('')
  try{
   const response=await workspaceFetch('/api/account-role',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:next})})
   const result=await response.json();if(!response.ok)throw new Error(result.error||uiText("No pudimos cambiar de perfil."))
   await import('@/lib/push-client').then(module=>module.detachPushDevice()).catch(()=>{})
   window.location.assign('/?perfil='+next+'#/inicio')
  }catch(error){setError(error instanceof Error?systemMessage(error.message):uiText("No pudimos cambiar de perfil. Intenta de nuevo."));setChanging(false)}
 }
 return <section className="account-role-switch" aria-label={uiText("Tu perfil en el Hub")}><div><b>{uiText("Tu cuenta ·") + " "}{star?'Coded Star':uiText("Administración")}</b>{error&&<p role="alert">{error}</p>}</div><button className="secondary-button" disabled={disabled||changing} onClick={()=>void change()}><ArrowLeftRight size={17}/>{changing?uiText("Cambiando…"):star?uiText("Ir a Administración"):uiText("Usar como Coded Star")}</button></section>
}
