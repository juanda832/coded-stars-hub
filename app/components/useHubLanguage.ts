'use client'

import {useContext, useEffect, useState} from 'react'
import {installUiCatalog} from '@/lib/ui-language'
import {LanguageContext} from './LanguagePicker'

let englishLoad: Promise<void> | undefined

function loadEnglish() {
  englishLoad ??= import('@/lib/ui-en.json').then(({default: catalog}) => {
    installUiCatalog(catalog)
  }).catch(error => {
    englishLoad = undefined
    throw error
  })
  return englishLoad
}

// The catalog is a versioned Next.js chunk. Sign-in and Spanish never fetch it.
export function useHubLanguage() {
  const language = useContext(LanguageContext)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(language === 'en' ? 'loading' : 'ready')
  useEffect(() => {
    if (language !== 'en') return
    let active = true
    void loadEnglish().then(() => {if (active) setStatus('ready')}, () => {if (active) setStatus('failed')})
    return () => { active = false }
  }, [language])
  return status
}
