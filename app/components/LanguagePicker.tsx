'use client'

import { Languages } from 'lucide-react'
import { createContext, useContext } from 'react'
import { UI_LANGUAGE_COOKIE, type UiLanguage } from '@/lib/ui-language'

export const LanguageContext = createContext<UiLanguage>('es')

export default function LanguagePicker() {
  const language = useContext(LanguageContext)
  const next = language === 'es' ? 'en' : 'es'
  const label = language === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'

  function changeLanguage() {
    const secure = window.location.protocol === 'https:' ? '; Secure' : ''
    document.cookie = UI_LANGUAGE_COOKIE + '=' + next + '; Path=/; Max-Age=31536000; SameSite=Lax' + secure
    window.location.reload()
  }

  return <button type="button" className="ui-language-picker" onClick={changeLanguage} aria-label={next.toUpperCase()+' · '+label} title={label}>
    <Languages size={17} aria-hidden="true"/>
    <span lang={next}>{next.toUpperCase()}</span>
  </button>
}
