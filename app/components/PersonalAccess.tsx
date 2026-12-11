'use client'
import {useAccessCopy} from './LanguagePreference'
import {Suspense} from 'react'
import {SignIn,useClerk,useUser} from '@clerk/nextjs'
import Brand from './Brand'
import {teamWorkspaceEnabled} from '@/lib/workspace-mode'
import {CommunityArtwork} from './HubArtwork'

export default function PersonalAccess({onRetry,signInPage=false}:{onRetry:()=>void;signInPage?:boolean}){
 const {isLoaded,isSignedIn}=useUser()
 const {signOut}=useClerk()
 const uiText = useAccessCopy()
 return <div className="access-page access-review">
  <section className="access-story"><Brand/><div className="access-story-copy"><p className="access-display-title">{uiText("Tu espacio")}<br/>{uiText("en CODED.")}</p><p>{uiText("Agenda, solicitudes y seguimiento de las Jornadas de Padres.")}</p><CommunityArtwork className="access-community-art"/></div><p className="access-footnote">{teamWorkspaceEnabled()?uiText("CODED Stars Hub · Equipo"):uiText("CODED Stars Hub · Beta con datos de prueba")}</p></section>
  <main className="access-form-side"><div className="access-card personal-access-card"><div className="access-mobile-brand"><Brand/></div>
   {isLoaded&&isSignedIn?<>
    <h1>{uiText("Revisa tu acceso")}</h1><p>{uiText("Tu sesión está iniciada, pero todavía no pudimos habilitar tu espacio. Verifica que estés usando el correo de tu cuenta.")}</p>
    <button className="primary full" onClick={onRetry}>{uiText("Volver a comprobar")}</button>
    <button className="secondary full" onClick={()=>void signOut({redirectUrl:'/'})}>{uiText("Usar otra cuenta")}</button>
   </>:<><h1>{uiText("Entrar al Hub")}</h1><p>{uiText("Usa el correo habilitado para tu cuenta.")}</p>{signInPage&&!isLoaded?<div className="access-widget-loading" role="status">{uiText("Verificando acceso…")}</div>:signInPage?<Suspense fallback={<p role="status">{uiText("Cargando acceso…")}</p>}><SignIn routing="path" path="/sign-in" withSignUp={false} transferable={false} fallbackRedirectUrl="/" appearance={{variables:{colorPrimary:'#6200c7',borderRadius:'14px'},options:{socialButtonsPlacement:'top'},elements:{rootBox:'personal-access-root',cardBox:'personal-access-box',dividerText:{fontSize:'13px',fontWeight:600,color:'#654479'},socialButtonsBlockButton:{minHeight:'46px'},formFieldInput:{minHeight:'46px',fontSize:'16px'},formButtonPrimary:{minHeight:'46px'},footerAction:{display:'none'}}}}/></Suspense>:<a className="primary full" href="/sign-in">{uiText("Continuar al acceso")}</a>}</>}
   {signInPage&&!isSignedIn&&<details className="sign-in-help"><summary>{uiText("¿Es tu primer ingreso?")}</summary><p>{uiText("Usa el correo habilitado por coordinación y completa la verificación que aparezca. Si no reconoce tu cuenta, consulta al equipo.")}</p></details>}
   <p className="access-privacy">{teamWorkspaceEnabled()?uiText("Acceso personal del equipo CODED. Usa solo información autorizada."):uiText("Las reuniones y los perfiles de estudiantes siguen usando datos de prueba.")}</p>
  </div></main>
 </div>
}
