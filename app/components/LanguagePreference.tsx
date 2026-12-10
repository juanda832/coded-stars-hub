'use client'

import type { ReactNode } from 'react'
import type { UiLanguage } from '@/lib/ui-language'
import { LanguageContext } from './LanguagePicker'

export default function LanguagePreference({ language, children }: { language: UiLanguage; children: ReactNode }) {
  return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>
}
