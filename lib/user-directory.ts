import 'server-only'
import { users as examples } from './demo-users'
import { requirePersonalAccess } from './auth-mode'
import { execute, query, queryOne, withDatabase, currentDatabaseScope } from './database'
import {exampleWorkspace} from './workspace-mode'
import {hasAssignedRole} from './account-roles'
import type { ManagedAccount, User } from './types'
import { WorkflowError } from './workflow-error'

// Real addresses are configured privately in the hosting environment.
const addresses:Record<string,string|undefined>={
 'admin-isa':process.env.CODED_ADMIN_ISA_EMAIL,
 'admin-ela':process.env.CODED_ADMIN_ELA_EMAIL,
}
const baseUsers:User[]=requirePersonalAccess()?examples.map(user=>({
 ...user,name:user.name.replace(/ · Demo$/,''),email:addresses[user.id]?.trim()||user.email,
})):examples
export const users:User[]=[...baseUsers,...(process.env.CODED_OWNER_EMAIL?.trim()?[{id:'admin-owner',name:'Juan',email:process.env.CODED_OWNER_EMAIL.trim(),role:'admin' as const,roles:['admin','star'] as User['roles'],initials:'JM'}]:[])]

export type PrivateAccount = ManagedAccount & { requestId:string; createdBy:string; providerId?:string }
export async function managedAccounts():Promise<PrivateAccount[]> {
 return (await query('SELECT json FROM records WHERE collection=? ORDER BY rowid','accounts')).map(row=>JSON.parse(String(row.json)))
}
export function accountView(account:PrivateAccount):ManagedAccount {
 const {id,name,email,role,initials,access,provisioning,createdAt,lastSeenAt,version}=account
 return {id,name,email,role,initials,access,provisioning,createdAt,lastSeenAt,version}
}
export async function saveAccount(account:PrivateAccount) {
 await execute('INSERT INTO records(collection,id,json) VALUES(?,?,?) ON CONFLICT(collection,id) DO UPDATE SET json=excluded.json','accounts',account.id,JSON.stringify(account))
}
export async function directoryUsers(includeInactive=false,knownAccounts?:PrivateAccount[]):Promise<User[]> {
 return withDatabase(async()=>[...users.filter(user=>exampleWorkspace(currentDatabaseScope())||['admin-isa','admin-ela','admin-owner'].includes(user.id)),...(knownAccounts??await managedAccounts()).filter(account=>account.provisioning==='ready'&&(includeInactive||account.access==='active')).map(({id,name,email,role,initials})=>({id,name,email,role,initials}))],undefined,{readOnly:true})
}
export async function assertAccountAccess(user:User) {
 if(user.reviewer&&(process.env.CODED_ALLOW_REAL_ACCOUNTS==='true'||!users.some(admin=>admin.id===user.reviewer!.id&&admin.role==='admin')))throw new WorkflowError('Este recorrido ya no está disponible.',401)
 const record=await queryOne('SELECT json FROM records WHERE collection=? AND id=?','accounts',user.id)
 if(!record){if(!users.some(known=>known.id===user.id&&hasAssignedRole(known,user.role)))throw new WorkflowError('Tu cuenta ya no tiene acceso. Consulta con coordinación.',401);return}
 const account=JSON.parse(String(record.json)) as PrivateAccount
 if(account.access!=='active'||account.provisioning!=='ready'||account.role!==user.role)throw new WorkflowError('Tu acceso está pausado. Consulta con coordinación.',401)
}
export async function recordAccountVisit(userId:string) {
 // Fixed staff and demo identities do not have a managed-account record.
 if (users.some(user => user.id === userId)) return
 const shouldRecord=(account:PrivateAccount)=>account.access==='active'&&account.provisioning==='ready'&&
   (!account.lastSeenAt||Date.now()-Date.parse(account.lastSeenAt)>3600000)
 // This is an existing, hourly access timestamp, not an event tracker.
 // Usual refreshes do not need an exclusive write transaction.
 const needed=await withDatabase(async()=>{
  const row=await queryOne('SELECT json FROM records WHERE collection=? AND id=?','accounts',userId)
  return !!row&&shouldRecord(JSON.parse(String(row.json)) as PrivateAccount)
 },undefined,{readOnly:true})
 if(!needed)return
 return withDatabase(async()=>{
  const row=await queryOne('SELECT json FROM records WHERE collection=? AND id=?','accounts',userId)
  if(!row)return
  const account=JSON.parse(String(row.json)) as PrivateAccount
  // Recheck in the write lock in case a parallel request already updated it.
  if(shouldRecord(account))await saveAccount({...account,lastSeenAt:new Date().toISOString()})
 })
}
