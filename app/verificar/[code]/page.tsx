import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { readPublicDemoCredential } from '@/lib/demo-credential-store'
import { readUiLanguage, UI_LANGUAGE_COOKIE } from '@/lib/ui-language'
import './verify.css'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title:'CODED Stars Hub · Demo', robots:{index:false,follow:false}, referrer:'no-referrer' }

export default async function VerifyDemo({ params }: {params:Promise<{code:string}>}) {
  const [{code}, jar]=await Promise.all([params,cookies()])
  const english=readUiLanguage(jar.get(UI_LANGUAGE_COOKIE)?.value) === 'en'
  let receipt
  let unavailable=false
  try { receipt = await readPublicDemoCredential(code) } catch { unavailable=true }
  const date = receipt && new Intl.DateTimeFormat(english ? 'en' : 'es', {dateStyle:'long',timeZone:'UTC'}).format(Date.parse(receipt.issuedAt))
  const heading = unavailable ? (english ? 'Verification unavailable' : 'Verificación temporalmente no disponible')
    : receipt?.status === 'issued' ? (english ? 'Demo record verified' : 'Constancia de demostración verificada')
    : receipt?.status === 'revoked' ? (english ? 'Demo record revoked' : 'Constancia de demostración revocada')
    : (english ? 'Demo record unavailable' : 'Constancia de demostración no disponible')
  return <main className="demo-verification">
    <section><p className="demo-verification-brand">CODED Stars Hub</p>
      <strong className="demo-verification-label">{english ? 'DEMONSTRATION — NOT AN OFFICIAL DOCUMENT' : 'DEMOSTRACIÓN — SIN VALIDEZ OFICIAL'}</strong>
      <h1>{heading}</h1>
      {date && <p>{english ? 'Demo issuance date' : 'Fecha de emisión de demostración'} · <time dateTime={receipt?.issuedAt}>{date}</time></p>}
      <p>{english ? 'This page only verifies the status of a fictional Hub record.' : 'Esta página confirma únicamente el estado de una constancia ficticia del Hub.'}</p>
      <a href="/">{english ? 'Open the Hub' : 'Abrir el Hub'}</a>
    </section>
  </main>
}
