'use client'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useEffect, useId, useState } from 'react'
import { Bell } from 'lucide-react'
import { bindPushWorker, detachPushDevice, pushApi, pushBindingEpoch, pushDeadline, pushWorkerEpoch, syncPushDevice } from '@/lib/push-client'
import { pushCategories, type PushCategory, type PushPreferences } from '@/lib/push-policy'
import { uiLanguage } from '@/lib/ui-language'

const copy = {
  title:['Avisos en este dispositivo','Notifications on this device'],
  description:['Recibe avisos elegidos por ti aunque el Hub esté cerrado. La pantalla bloqueada muestra únicamente un mensaje general. Los detalles quedan en el Hub.',
    'Receive only the notifications you choose, even when the Hub is closed. Your lock screen shows a general message. Details stay in the Hub.'],
  unavailable:['Los avisos del dispositivo todavía no están habilitados en este espacio.','Device notifications are not enabled for this workspace yet.'],
  unsupported:['Tu navegador no ofrece avisos web para este sitio.','Your browser does not provide web notifications for this site.'],
  ios:['En iPhone o iPad, añade el Hub a la pantalla de inicio desde Safari y ábrelo allí para activar avisos.',
    'On iPhone or iPad, add the Hub to the Home Screen from Safari and open it there to enable notifications.'],
  blocked:['El navegador bloqueó el permiso. Puedes cambiarlo en los ajustes del sitio.','Your browser blocked permission. You can change it in this site’s settings.'],
  meetings:['Confirmaciones y cambios de JDP','JDP confirmations and changes'],
  messages:['Consultas y respuestas','Questions and replies'],
  opportunities:['Nuevas oportunidades','New opportunities'],
  followUp:['Resultados e incidencias','Results and issues'],
  reminders:['Recordatorios y pendientes','Reminders and pending tasks'],
  preferences:['Tipos de aviso','Notification categories'],
  quiet:['Horas de silencio','Quiet hours'],
  from:['Desde','From'],
  until:['Hasta','Until'],
  timezone:['Zona horaria','Time zone'],
  signout:['Al cerrar sesión se desactivan los avisos de este dispositivo.','Signing out disables notifications on this device.'],
  activate:['Activar avisos','Enable notifications'],
  deactivate:['Desactivar en este dispositivo','Disable on this device'],
  save:['Guardar preferencias','Save preferences'],
  saved:['Preferencias guardadas.','Preferences saved.'],
  active:['Avisos activados en este dispositivo.','Notifications enabled on this device.'],
  off:['Avisos desactivados en este dispositivo.','Notifications disabled on this device.'],
  loading:['Comprobando avisos…','Checking notifications…'],
  invalid:['Indica ambas horas de silencio o déjalas vacías. El inicio y el fin deben ser distintos.',
    'Enter both quiet hours or leave them empty. Start and end times must be different.'],
  failed:['No pudimos actualizar los avisos. Comprueba el permiso y vuelve a intentarlo.','Unable to update notifications. Check permission and try again.'],
  workerUpdate:['Actualiza la aplicación del Hub en Mi cuenta antes de volver a activar los avisos.','Update the Hub app in My Account before enabling notifications again.'],
  retry:['Volver a comprobar','Check again'],
} as const

function encodedKey(publicKey: string) { return Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),value=>value.charCodeAt(0)) }

export default function PushControls() {
  const language = uiLanguage()
  const text = (key: keyof typeof copy) => copy[key][language === 'en' ? 1 : 0]
  const titleId = useId()
  const [preferences,setPreferences] = useState<PushPreferences>({categories:['meetings','messages'],language,zone:'UTC',quietStart:'',quietEnd:''})
  const [publicKey,setKey] = useState('')
  const [worker,setWorker] = useState<ServiceWorkerRegistration>()
  const [active,setActive] = useState(false)
  const [busy,setBusy] = useState(false)
  const [state,setState] = useState<'loading'|'unavailable'|'unsupported'|'ios'|'ready'|'failed'|'workerUpdate'>('loading')
  const [attempt,setAttempt]=useState(0)
  const [feedback,setFeedback] = useState<'blocked'|'invalid'|'failed'|'active'|'saved'|'off'>()

  useEffect(()=>{
    setState('loading')
    let mounted = true
    const epoch = pushBindingEpoch()
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?:boolean}).standalone === true
    async function start() {
      const response = await workspaceFetch('/api/push',{cache:'no-store',signal:AbortSignal.timeout(4000)})
      if (!response.ok) throw new Error('push')
      const {publicKey:key} = await response.json() as {publicKey?:string}
      if (!mounted) return
      if (!key) { setState('unavailable'); return }
      if (ios && !standalone) { setState('ios'); return }
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { setState('unsupported'); return }
      const registration = await pushDeadline(navigator.serviceWorker.ready,4500)
      if (!mounted) return
      setWorker(registration)
      setKey(key)
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      setPreferences(previous=>({...previous,zone}))
      const subscription = await pushDeadline(registration.pushManager.getSubscription())
      const workerEpoch=await pushWorkerEpoch(registration.active)
      if (subscription) {
        const device = await pushApi({action:'state',endpoint:subscription.endpoint,language})
        if (!mounted) return
        if (device.active && device.preferences && device.binding) {
          setActive(await bindPushWorker(registration.active,device.binding,epoch,workerEpoch))
          setPreferences(device.preferences)
        } else await syncPushDevice(language,false,()=>mounted)
      }
      if (mounted) setState('ready')
    }
    const timer = window.setTimeout(()=>{ if (mounted) setState(previous=>previous==='loading'?'failed':previous) },6500)
    void start().catch(error=>{if(mounted)setState(error instanceof Error&&error.message==='push_worker_update'?'workerUpdate':'failed')}).finally(()=>window.clearTimeout(timer))
    return ()=>{mounted=false;window.clearTimeout(timer)}
  },[language,attempt])

  function toggle(category: PushCategory) {
    setPreferences(previous=>({...previous,categories:previous.categories.includes(category)
      ? previous.categories.filter(item=>item!==category) : [...previous.categories,category]}))
  }

  async function save() {
    if (!worker || !publicKey || busy) return
    if (Boolean(preferences.quietStart) !== Boolean(preferences.quietEnd) ||
        (Boolean(preferences.quietStart) && preferences.quietStart === preferences.quietEnd)) {
      setFeedback('invalid')
      return
    }
    setBusy(true)
    setFeedback(undefined)
    const epoch = pushBindingEpoch()
    let subscriptionToDiscard: PushSubscription | undefined
    try {
      if (!active && Notification.permission==='denied') { setFeedback('blocked'); return }
      // subscribe() starts from the user's gesture, including on iOS. Do not
      // await other work before asking the browser for its voluntary consent.
      const subscription = active
        ? await pushDeadline(worker.pushManager.getSubscription())
        : await worker.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:encodedKey(publicKey)})
      if(!active)subscriptionToDiscard=subscription??undefined
      if (!subscription) throw new Error('push')
      if(epoch!==pushBindingEpoch())throw new Error('push_stale')
      const workerEpoch=await pushWorkerEpoch(worker.active)
      const endpoint = subscription.endpoint
      const device = await pushApi(active
        ? {action:'preferences',endpoint,preferences}
        : {action:'enable',subscription:subscription.toJSON(),preferences})
      if (!device.binding || !await bindPushWorker(worker.active,device.binding,epoch,workerEpoch)) {
        if(subscriptionToDiscard&&device.binding&&epoch===pushBindingEpoch())
          await pushApi({action:'disable',endpoint,binding:device.binding}).catch(()=>{})
        setActive(false)
        throw new Error('push')
      }
      setActive(true)
      setFeedback(active?'saved':'active')
    } catch {
      if(subscriptionToDiscard&&epoch===pushBindingEpoch())await pushDeadline(subscriptionToDiscard.unsubscribe()).catch(()=>{})
      setFeedback(Notification.permission==='denied'?'blocked':'failed')
    } finally { setBusy(false) }
  }

  async function disable() {
    if (!worker || busy) return
    setBusy(true)
    setFeedback(undefined)
    try {
      const removed=await detachPushDevice()
      setActive(false)
      setFeedback(removed.worker&&removed.server&&removed.browser?'off':'failed')
    } catch { setFeedback('failed') }
    finally { setBusy(false) }
  }

  return <section className="account-profile-form" aria-labelledby={titleId}>
    <h2 id={titleId}><Bell size={18} aria-hidden="true"/> {text('title')}</h2>
    <p>{text('description')}</p>
    {state !== 'ready' ? <><p role="status">{text(state)}</p>{(state==='failed'||state==='workerUpdate')&&<button type="button" className="secondary-button" onClick={()=>setAttempt(value=>value+1)}>{text('retry')}</button>}</> : <form onSubmit={event=>{event.preventDefault();void save()}}>
      <fieldset className="profile-choices" disabled={busy}>
        <legend>{text('preferences')}</legend>
        {pushCategories.map(category=><label key={category} className="choice-pill">
          <input type="checkbox" checked={preferences.categories.includes(category)} onChange={()=>toggle(category)}/><span>{text(category)}</span>
        </label>)}
      </fieldset>
      <fieldset className="profile-choices" disabled={busy}>
        <legend>{text('quiet')}</legend>
        <label className="field-label">{text('from')} <input className="input" type="time" value={preferences.quietStart} onChange={event=>setPreferences(previous=>({...previous,quietStart:event.target.value}))}/></label>
        <label className="field-label">{text('until')} <input className="input" type="time" value={preferences.quietEnd} onChange={event=>setPreferences(previous=>({...previous,quietEnd:event.target.value}))}/></label>
      </fieldset>
      <p>{text('timezone')} · {preferences.zone.replaceAll('_',' ')}</p>
      <p>{text('signout')}</p>
      <div className="account-save">
        {active && <button type="button" className="secondary-button" disabled={busy} onClick={()=>void disable()}>{text('deactivate')}</button>}
        <button className="primary" disabled={busy}>{text(active?'save':'activate')}</button>
      </div>
      {feedback && <p role={feedback==='failed'||feedback==='invalid'||feedback==='blocked'?'alert':'status'}>{text(feedback)}</p>}
    </form>}
  </section>
}
