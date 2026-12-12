'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import { uiLanguage, uiText } from '@/lib/ui-language'

type InstallEvent = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: string }> }

let installEvent: InstallEvent | undefined
let installedHere = false
let hubRegistration: ServiceWorkerRegistration | undefined
const changed = 'hub-pwa-changed'

function signal() { window.dispatchEvent(new Event(changed)) }

export function PwaBridge() {
  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); installEvent = event as InstallEvent; signal() }
    const onInstalled = () => { installedHere = true; installEvent = undefined; signal() }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    function register() {
      if (!('serviceWorker' in navigator)) return
      void navigator.serviceWorker.register('/hub-worker.js', {updateViaCache:'none'}).then(registration => {
        hubRegistration = registration
        signal()
        registration.addEventListener('updatefound', () => {
          registration.installing?.addEventListener('statechange', signal)
        })
      }).catch(() => {})
    }
    const timer = window.setTimeout(register, 1200)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  return null
}

export default function PwaControls() {
  const [, rerender] = useState(0)
  const [installed, setInstalled] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [ios, setIos] = useState(false)
  const [macSafari, setMacSafari] = useState(false)
  const [feedback,setFeedback]=useState<'install'|'update'>()
  const updateCleanup=useRef<(()=>void)|undefined>(undefined)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)')
    const refresh = () => {
      setInstalled(installedHere || standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)
      rerender(current => current + 1)
    }
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1))
    setMacSafari(/Macintosh.*Version.*Safari/.test(navigator.userAgent))
    refresh()
    window.addEventListener(changed, refresh)
    standalone.addEventListener('change', refresh)
    return () => {
      window.removeEventListener(changed, refresh)
      standalone.removeEventListener('change', refresh)
      updateCleanup.current?.()
    }
  }, [])

  async function install() {
    const event = installEvent
    if (!event) return
    setFeedback(undefined)
    try{
      await event.prompt()
      const choice = await event.userChoice
      if (choice.outcome === 'accepted') installedHere = true
    }catch{setFeedback('install')}
    finally{installEvent = undefined;signal()}
  }

  function update() {
    const waiting = hubRegistration?.waiting
    if (!waiting) return
    setFeedback(undefined)
    setUpdating(true)
    const onController=()=>{cleanup();window.location.reload()}
    const fail=()=>{cleanup();setUpdating(false);setFeedback('update')}
    const timer=window.setTimeout(fail,8000)
    const cleanup=()=>{window.clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',onController);updateCleanup.current=undefined}
    updateCleanup.current=cleanup
    navigator.serviceWorker.addEventListener('controllerchange',onController,{once:true})
    try{waiting.postMessage({type:'ACTIVATE_HUB_UPDATE'})}catch{fail()}
  }

  const english=uiLanguage()==='en'
  return <section className="account-profile-form" aria-label={uiText('Aplicación del Hub')}>
    <h2>{uiText('Aplicación del Hub')}</h2>
    {installed ? <p>{uiText('El Hub está instalado en este dispositivo.')}</p> : <>
      <p>{uiText('Abre el Hub desde la pantalla de inicio o el escritorio.')}</p>
      {installEvent ? <button type="button" className="secondary-button" onClick={() => void install()}><Download size={17} aria-hidden="true"/> {uiText('Instalar el Hub')}</button>
        : <p>{uiText(ios ? 'En Safari, abre Compartir y elige Añadir a pantalla de inicio.'
          : macSafari ? 'En Safari para Mac, abre Archivo y elige Añadir al Dock.'
          : 'Busca Instalar aplicación en el menú del navegador. La opción depende del dispositivo y del navegador.')}</p>}
    </>}
    {hubRegistration?.waiting && <p><button type="button" className="secondary-button" disabled={updating} onClick={update}>
      <RefreshCw size={17} aria-hidden="true"/> {uiText('Actualizar el Hub')}
    </button> {uiText('Guarda tu trabajo antes de actualizar.')}</p>}
    {feedback&&<p role="status">{feedback==='install'
      ? english?'The installation prompt could not open. Use your browser menu and try again.':'No pudimos abrir el aviso de instalación. Usa el menú del navegador y vuelve a intentar.'
      : english?'The update could not be confirmed. Save your work and reopen the Hub.':'No pudimos confirmar la actualización. Guarda tu trabajo y vuelve a abrir el Hub.'}</p>}
  </section>
}
