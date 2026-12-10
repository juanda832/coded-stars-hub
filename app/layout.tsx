import {ClerkProvider} from '@clerk/nextjs'
import {enUS, esES} from '@clerk/localizations'
import {cookies} from 'next/headers'
import {createUiCopy, readUiLanguage, UI_LANGUAGE_COOKIE} from '@/lib/ui-language'
import english from '@/lib/ui-en.json'
import LanguagePreference from './components/LanguagePreference'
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

export const metadata = { title: 'CODED Stars Hub', icons: {icon:'/brand/coded-icon.png',apple:'/brand/coded-icon.png'} }

export default async function RootLayout({children}:{children:React.ReactNode}) {
  const language = readUiLanguage((await cookies()).get(UI_LANGUAGE_COOKIE)?.value)
  const {text} = createUiCopy(language === 'en' ? english : undefined)
  const clerk = language === 'en' ? enUS : esES
  const app = <LanguagePreference language={language}>
    <div className="access-page-language"><LanguagePicker/></div>
    {children}
  </LanguagePreference>

  return <html lang={language}><head>{language === 'en' && <script
    id="hub-english-copy"
    type="application/json"
    dangerouslySetInnerHTML={{__html: JSON.stringify(english).replaceAll('<', '\\u003c')}}
  />}</head><body>{personalAccessEnabled() ?
    <ClerkProvider signInUrl="/sign-in" localization={{...clerk,
      dividerText: text('Ingresar con correo'),
      formFieldInputPlaceholder__emailAddress: text('nombre@correo.com'),
      signIn:{...clerk.signIn,start:{...clerk.signIn?.start,subtitle:text('para continuar a CODED Stars Hub')}},
    }}>{app}</ClerkProvider> : app}</body></html>
}
