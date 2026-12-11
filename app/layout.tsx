import {ClerkProvider} from '@clerk/nextjs'
import {enUS, esES} from '@clerk/localizations'
import {cookies} from 'next/headers'
import {createUiCopy, readUiLanguage, UI_LANGUAGE_COOKIE} from '@/lib/ui-language'
import english from '@/lib/ui-en.json'
import LanguagePreference from './components/LanguagePreference'
import { PwaBridge } from './components/PwaControls'
import LanguagePicker from './components/LanguagePicker'
import {personalAccessEnabled} from '@/lib/auth-mode'
import './globals.css'
import './theme.css'
import './experience.css'
import './journey.css'
import './brand-theme.css'
import './contribution.css'
import './assistant.css'
import './refinements.css'
import './presentation.css'
import './orlando.css'
import './participation-studio.css'
import './photography.css'
import './agenda-refinement.css'
import './application-preparation.css'
import './communication-refinement.css'
import './staff-refinement.css'
import './review-presentation.css'
import './invitation-photography.css'
import './connection.css'
import './accounts.css'
import './beta-review.css'
import './calendar.css'
import './language.css'

export const metadata = { title: 'CODED Stars Hub', manifest:'/manifest.webmanifest', appleWebApp:{capable:true,statusBarStyle:'default' as const}, icons: {icon:'/brand/coded-icon.png',apple:'/brand/apple-touch-icon.png'} }
export const viewport = {themeColor:'#301b54'}

// These messages support first paint and the fallback before loading the workspace.
const accessKeys = [
  "Acceso personal del equipo CODED. Usa solo información autorizada.",
  "CODED Stars Hub · Beta con datos de prueba",
  "CODED Stars Hub · Equipo",
  "Cargando acceso…",
  "Continuar al acceso",
  "Entrar al Hub",
  "Las reuniones y los perfiles de estudiantes siguen usando datos de prueba.",
  "Revisa tu acceso",
  "Tu espacio",
  "Tu sesión está iniciada, pero todavía no pudimos habilitar tu espacio. Verifica que estés usando el correo de tu cuenta.",
  "Usa el correo habilitado para tu cuenta.",
  "Usa el correo habilitado por coordinación y completa la verificación que aparezca. Si no reconoce tu cuenta, consulta al equipo.",
  "Usar otra cuenta",
  "Volver a comprobar",
  "en CODED.",
  "¿Es tu primer ingreso?",
  "Verificando acceso…",
  "Agenda, solicitudes y seguimiento de las Jornadas de Padres.",
] as const

export default async function RootLayout({children}:{children:React.ReactNode}) {
  const language = readUiLanguage((await cookies()).get(UI_LANGUAGE_COOKIE)?.value)
  const {text} = createUiCopy(language === 'en' ? english : undefined)
  const clerk = language === 'en' ? enUS : esES
  const accessCatalog = language === 'en' ? Object.fromEntries(accessKeys.map(key => [key, text(key)])) : undefined
  const app = <LanguagePreference language={language} accessCatalog={accessCatalog}>
    <div className="access-page-language"><LanguagePicker/></div>
    <PwaBridge/>
    {children}
  </LanguagePreference>

  return <html lang={language}><body>{personalAccessEnabled() ?
    <ClerkProvider signInUrl="/sign-in" localization={{...clerk,
      dividerText: text('Ingresar con correo'),
      formFieldInputPlaceholder__emailAddress: text('nombre@correo.com'),
      signIn:{...clerk.signIn,start:{...clerk.signIn?.start,subtitle:text('para continuar a CODED Stars Hub')}},
    }}>{app}</ClerkProvider> : app}</body></html>
}
