'use client'

import {createContext, useContext, useMemo, type ReactNode} from 'react'
import {createUiCopy, type UiCatalog, type UiLanguage} from '@/lib/ui-language'
import {LanguageContext} from './LanguagePicker'

const AccessCopyContext = createContext<ReturnType<typeof createUiCopy>>(createUiCopy())

export function useAccessCopy() {
  return useContext(AccessCopyContext).text
}

export default function LanguagePreference({language, accessCatalog, children}: {
  language: UiLanguage
  accessCatalog?: UiCatalog
  children: ReactNode
}) {
  const copy = useMemo(() => createUiCopy(accessCatalog), [accessCatalog])
  return <LanguageContext.Provider value={language}>
    <AccessCopyContext.Provider value={copy}>{children}</AccessCopyContext.Provider>
  </LanguageContext.Provider>
}
