'use client'
import { uiText } from '@/lib/ui-language'
import { RefreshCw, WifiOff } from 'lucide-react'
import { useContext } from 'react'
import { LanguageContext } from './LanguagePicker'
import Brand from './Brand'
import type { HubSnapshot } from '@/lib/hub-client'

export function HubLoading() {
  const language = useContext(LanguageContext)
  return <div className="loading" role="status"><Brand/><span className="loading-orbit" aria-hidden="true"/><p>{language === 'en' ? 'Loading your workspace…' : 'Cargando tu espacio…'}</p></div>
}
export function HubLoadFailure({issue,onRetry,onLogout}:{issue:HubSnapshot['issue'];onRetry:()=>void;onLogout:()=>void}) {
  return <main className="hub-load-failure"><Brand/><section><span className="connection-icon" aria-hidden="true">{issue==='offline'?<WifiOff/>:<RefreshCw/>}</span><h1>{issue==='offline'?uiText("Necesitas conexión para entrar"):uiText("No pudimos cargar tu espacio")}</h1><p>{issue==='offline'?uiText("Conéctate a internet y vuelve a intentarlo."):uiText("Hay un problema para cargar la información. Vuelve a intentarlo en unos momentos.")}</p><button className="primary" onClick={onRetry}><RefreshCw size={17}/>{uiText("Volver a intentar")}</button><button className="text-link" onClick={onLogout}>{uiText("Cerrar sesión")}</button></section></main>
}
export function ConnectionNotice({issue,refreshing,onRetry}:{issue:HubSnapshot['issue'];refreshing:boolean;onRetry:()=>void}) {
  if(!issue)return null
  return <div className="connection-notice" role="status"><span aria-hidden="true">{issue==='offline'?<WifiOff size={20}/>:<RefreshCw size={20}/>}</span><div><b>{issue==='offline'?uiText("Sin conexión"):uiText("La información necesita actualizarse")}</b><p>{issue==='offline'?uiText("Puedes revisar lo que ya cargó. Para guardar cambios necesitas conexión."):uiText("Seguimos mostrando la última información disponible. Vuelve a actualizar antes de hacer cambios.")}</p></div><button className="secondary-button" disabled={refreshing} onClick={onRetry}>{refreshing?uiText("Actualizando…"):uiText("Actualizar")}</button></div>
}
