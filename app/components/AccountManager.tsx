'use client'
import { uiPhrase, uiText } from '@/lib/ui-language'
import { useId, useState } from 'react'
import { ArrowRight, Check, Copy, LockKeyhole, Pause, Play, Plus, Search, ShieldCheck, Users } from 'lucide-react'
import type { AccountPolicy, HubData, ManagedAccount } from '@/lib/types'
import type { HubAction } from './StarExperience'
import Dialog from './Dialog'

const roleLabel={star:'Coded Star',host:'Anfitrión',admin:'Administración'}
function AccountForm({policy,busy,error,action,onClose}:{policy:AccountPolicy;busy:boolean;error:string;action:HubAction;onClose:()=>void}) {
 const id=useId()
 const [form,setForm]=useState(()=>({name:'',email:'',role:'star',requestId:crypto.randomUUID()}))
 const [review,setReview]=useState(false)
 return <Dialog title={review?uiText("Revisar acceso"):uiText("Nuevo acceso")} onClose={()=>{if(!busy)onClose()}} className="account-editor">
  <p className="account-editor-intro">{review?uiText("Comprueba los datos antes de guardar."):uiText("Tres datos para preparar su espacio en el Hub.")}</p>
  <form onSubmit={async event=>{event.preventDefault();if(!review){setReview(true);return}if(await action({action:'account_create',...form},policy.personal?'Acceso preparado. La persona deberá verificar su correo al entrar.':'Perfil de prueba creado.'))onClose()}}>
   <fieldset disabled={busy}>
    {review?<div className="account-review"><span className="avatar">{form.name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toUpperCase()}</span><h3>{form.name}</h3><p>{form.email}</p><span>{roleLabel[form.role as 'star'|'host']}</span></div>:<>
     <label htmlFor={id+'-name'}>{uiText("Nombre")}</label><input id={id+'-name'} autoComplete="off" required minLength={2} maxLength={80} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder={uiText("Nombre y apellido")}/>
     <label htmlFor={id+'-email'}>{uiText("Correo electrónico")}</label><input id={id+'-email'} type="email" autoComplete="off" required maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder={policy.allowReal?uiText("nombre@correo.com"):uiText("nombre@example.com")} aria-describedby={id+'-privacy'}/>
     <fieldset className="account-role-choices"><legend>{uiText("Tipo de cuenta")}</legend>{(['star','host'] as const).map(role=><label key={role} className={form.role===role?'selected':''}><input type="radio" name={id+'-role'} value={role} checked={form.role===role} onChange={()=>setForm({...form,role})}/><span><b>{roleLabel[role]}</b><small>{role==='star'?uiText("Solicita participar y comparte su experiencia."):uiText("Consulta sus reuniones y el Star asignado.")}</small></span></label>)}</fieldset>
    </>}
    <p className="account-form-note" id={id+'-privacy'}><ShieldCheck size={18}/><span>{!policy.allowReal?uiText("Para esta revisión, usa nombres ficticios y correos @example.com. El uso de datos reales se habilitará con coordinación."):policy.personal?uiText("Registra únicamente personas autorizadas. El correo queda visible solo para administración."):uiText("Este perfil se guardará en la demostración local.")}</span></p>
    {review&&<p className="account-form-detail">{policy.personal?policy.allowReal?uiText("No se enviará ningún correo ni se creará una contraseña compartida. Entrará con este correo y deberá verificar que le pertenece."):uiText("Este acceso es ficticio. Los buzones @example.com no reciben códigos; usa los recorridos de «Revisión beta» para probar los perfiles."):uiText("Podrás entrar desde la demostración con este correo y la contraseña de prueba.")}</p>}
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="account-editor-actions"><button type="button" className="secondary-button" onClick={()=>review?setReview(false):onClose()}>{review?uiText("Corregir datos"):uiText("Cancelar")}</button><button className="primary">{busy?uiText("Preparando…"):review?uiText("Preparar acceso"):<>{uiText("Revisar") + " "}<ArrowRight size={17}/></>}</button></div>
   </fieldset>
  </form>
 </Dialog>
}

function accountStatus(account:ManagedAccount,personal:boolean) {
 if(account.access==='paused')return {label:uiText("Pausado"),className:'paused'}
 if(account.provisioning==='pending')return {label:uiText("Falta completar"),className:'pending'}
 if(!personal)return {label:uiText("Perfil de prueba"),className:'ready'}
 return account.lastSeenAt?{label:uiText("Ya ingresó"),className:'ready'}:{label:uiText("Pendiente de primer acceso"),className:'waiting'}
}
export default function AccountManager({data,busy,error,action,onClearError}:{data:HubData;busy:boolean;error:string;action:HubAction;onClearError:()=>void}) {
 const [search,setSearch]=useState(''),[filter,setFilter]=useState('all'),[creating,setCreating]=useState(false)
 const [changing,setChanging]=useState<ManagedAccount|null>(null),[copied,setCopied]=useState(''),[copyError,setCopyError]=useState('')
 const policy=data.accountPolicy||{personal:false,allowReal:false},accounts=data.accounts||[]
 const normalized=search.trim().toLocaleLowerCase('es')
 const visible=accounts.filter(account=>(filter==='all'||filter==='paused'?filter!=='paused'||account.access==='paused':account.role===filter)&&(!normalized||(account.name+' '+account.email).toLocaleLowerCase('es').includes(normalized)))
 const administrators=data.team.filter(user=>user.role==='admin'&&(!policy.personal||['admin-isa','admin-ela','admin-owner'].includes(user.id)))
 const startCreate=()=>{onClearError();setCreating(true)}
 async function copyAccess(id:string){setCopyError('');try{await navigator.clipboard.writeText(window.location.origin+'/');setCopied(id)}catch{setCopyError('No pudimos copiar el enlace. Puedes copiar la dirección de esta página desde el navegador.')}}
 return <>
  <div className="page-heading"><div><h1>{uiText("Cuentas")}</h1><p>{uiText("Un acceso propio para cada persona.")}</p></div><button className="primary" onClick={startCreate} disabled={busy}><Plus size={18}/>{" " + uiText("Nuevo acceso")}</button></div>
  <section className="account-management-intro"><div className="account-intro-icon"><Users size={25}/></div><div><h2>{uiText("Tu equipo, en un mismo lugar")}</h2><p>{uiText("Prepara cuentas de Stars y anfitriones. Cada persona verá las herramientas que le corresponden.")}</p></div><span><LockKeyhole size={15}/>{" " + uiText("Solo administración")}</span></section>
  {error&&!creating&&!changing&&<p className="error" role="alert">{error}</p>}
  <section className="managed-directory" aria-label={uiText("Accesos de Stars y anfitriones")}>
   <div className="directory-heading"><h2>{uiText("Stars y anfitriones") + " "}<span>{accounts.length}</span></h2><p>{policy.allowReal?uiText("Los correos de este directorio son privados."):uiText("La beta admite altas con datos ficticios @example.com.")}</p></div>
   <div className="directory-tools"><label className="directory-search"><Search size={18}/><input aria-label={uiText("Buscar una cuenta")} placeholder={uiText("Buscar por nombre o correo")} value={search} onChange={e=>setSearch(e.target.value)}/></label><label className="directory-filter"><span>{uiText("Mostrar")}</span><select aria-label={uiText("Filtrar cuentas")} value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{uiText("Todas las cuentas")}</option><option value="star">Coded Stars</option><option value="host">{uiText("Anfitriones")}</option><option value="paused">{uiText("Accesos pausados")}</option></select></label></div>
   {visible.length?<div className="managed-account-list">{visible.map(account=>{const status=accountStatus(account,policy.personal);return <article className="managed-account" key={account.id}><span className="avatar">{account.initials}</span><div className="managed-account-person"><h3>{account.name}</h3><p>{account.email}</p><span>{roleLabel[account.role]}</span></div><div className="managed-account-state"><span className={'account-state '+status.className}>{status.label}</span><small>{account.access==='paused'?uiText("Su historial se conserva."):account.provisioning==='pending'?uiText("El alta está guardada."):policy.personal?uiText("Acceso individual, sin contraseña compartida."):uiText("Disponible en la demostración local.")}</small></div><div className="managed-account-actions">{account.provisioning==='pending'?<button className="secondary-button" disabled={busy} onClick={()=>void action({action:'account_complete',accountId:account.id},'Acceso preparado.')}>{uiText("Completar alta")}</button>:account.access==='active'?<button className="secondary-button" onClick={()=>void copyAccess(account.id)}>{copied===account.id?<Check size={15}/>:<Copy size={15}/>} {copied===account.id?uiText("Enlace copiado"):uiText("Copiar acceso")}</button>:null}<button className="account-pause-button" disabled={busy} onClick={()=>{onClearError();setChanging(account)}} aria-label={uiPhrase("{0} acceso de {1}", [account.access==='active'?'Pausar':'Reactivar', account.name])}>{account.access==='active'?<Pause size={16}/>:<Play size={16}/>} {account.access==='active'?uiText("Pausar"):uiText("Reactivar")}</button></div></article>})}</div>:<div className="directory-empty"><Users size={30}/><h3>{accounts.length?uiText("No encontramos esa cuenta"):uiText("Prepara el primer acceso")}</h3><p>{accounts.length?uiText("Prueba otro nombre o cambia el filtro."):uiText("Agrega un Star o anfitrión para revisar su espacio en el Hub.")}</p><button className="secondary-button" onClick={()=>{if(accounts.length){setSearch('');setFilter('all')}else startCreate()}}>{accounts.length?uiText("Limpiar búsqueda"):uiText("Agregar una cuenta de prueba")}</button></div>}
   {copyError&&<p className="error" role="alert">{copyError}</p>}
   {copied&&<p className="directory-copy-note" role="status">{uiText("Enlace copiado. No se ha enviado ningún mensaje.")}</p>}
  </section>
  <section className="directory-admins"><div><h2>{uiText("Administración")}</h2><p>{uiText("Los permisos de administración se gestionan por separado.")}</p></div>{administrators.map(user=><article key={user.id}><span className="avatar">{user.initials}</span><div><b>{user.name.replace(/ · Demo$/,'')}</b><small>{user.email}</small></div><ShieldCheck size={19}/></article>)}</section>
  <p className="directory-footnote">{uiText("Pausar un acceso impide entrar al Hub y conserva sus reuniones y solicitudes. No cancela ni reasigna participaciones.")}</p>
  {creating&&<AccountForm policy={policy} busy={busy} error={error} action={action} onClose={()=>{setCreating(false);onClearError()}}/>}
  {changing&&<Dialog title={changing.access==='active'?uiText("¿Pausar este acceso?"):uiText("¿Reactivar este acceso?")} onClose={()=>{if(!busy)setChanging(null)}} className="account-editor"><div className="account-change-person"><span className="avatar">{changing.initials}</span><div><b>{changing.name}</b><p>{changing.email}</p></div></div><p className="account-form-detail">{changing.access==='active'?uiText("No podrá consultar ni modificar el Hub. Sus solicitudes y asignaciones se conservarán para que coordinación las revise."):uiText("Podrá volver a entrar con los mismos permisos. Las participaciones seguirán como estaban.")}</p>{error&&<p className="error" role="alert">{error}</p>}<div className="account-editor-actions"><button className="secondary-button" disabled={busy} onClick={()=>setChanging(null)}>{uiText("Cancelar")}</button><button className="primary" disabled={busy} onClick={async()=>{if(await action({action:'account_access',accountId:changing.id,version:changing.version,access:changing.access==='active'?'paused':'active'},changing.access==='active'?'Acceso pausado. Su historial se conserva.':'Acceso reactivado.'))setChanging(null)}}>{busy?uiText("Guardando…"):changing.access==='active'?uiText("Pausar acceso"):uiText("Reactivar acceso")}</button></div></Dialog>}
 </>
}
