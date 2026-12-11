'use client'

import { useState } from 'react'
import { Printer } from 'lucide-react'
import type { PortfolioContribution, PortfolioEntry } from '@/lib/portfolio'
import { uiLanguage } from '@/lib/ui-language'
import Dialog from './Dialog'
import { portfolioText as t } from './Portfolio.copy'

export function formatPortfolioMonth(month: string) {
  if (!month) return t('noneDate')
  return new Intl.DateTimeFormat(uiLanguage(), { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(month + '-01T00:00:00Z'))
}

export function portfolioProgram(program: string) {
  if (program === 'Orlando' || program === 'London' || program === 'Tokyo') return t(program)
  return t('jdp')
}

export function portfolioHighlights(item: PortfolioContribution): string[] {
  const labels: string[] = []
  if (item.confirmed) labels.push(t('confirmed'))
  if (item.attendance === 'recorded') labels.push(t('attendance'))
  if (item.testimony === 'recorded') labels.push(t('testimony'))
  if (item.testimony === 'no_turn') labels.push(t('noTurn'))
  if (item.attendance === 'disputed' || item.testimony === 'disputed') labels.push(t('disputed'))
  if (item.attendance === 'unconfirmed') labels.push(t('attendanceUnknown'))
  if (item.testimony === 'not_recorded') labels.push(t('noTestimony'))
  if (item.validated) labels.push(t('validated'))
  if (item.cancelled) labels.push(t('cancelled'))
  return labels
}

function openPrint(entries: PortfolioEntry[], contributions: PortfolioContribution[]) {
  const view = window.open('', '_blank')
  if (!view) return false
  view.opener = null
  const doc = view.document
  doc.title = t('exportTitle')
  doc.documentElement.lang = uiLanguage()
  const add = <K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') => {
    const element = doc.createElement(tag)
    element.textContent = text
    parent.append(element)
    return element
  }
  const charset = doc.createElement('meta')
  charset.setAttribute('charset', 'UTF-8')
  doc.head.append(charset)
  const viewport = doc.createElement('meta')
  viewport.name = 'viewport'
  viewport.content = 'width=device-width,initial-scale=1'
  doc.head.append(viewport)
  add(doc.head, 'style', 'body{margin:2rem auto;padding:0 1rem;max-width:46rem;font:15px/1.5 system-ui,sans-serif;color:#251936}header{border-bottom:1px solid #a087b6;margin-bottom:1rem}li{margin:.65rem 0;break-inside:avoid;overflow-wrap:anywhere}.actions{border-bottom:1px solid #ddd;padding:.75rem 0}button{font:inherit;min-height:44px}h2{break-after:avoid}@media print{.actions{display:none}body{margin:0;padding:0}}')
  const main = add(doc.body, 'main')
  const header = add(main, 'header')
  add(header, 'h1', t('exportTitle'))
  add(header, 'p', t('printFootnote'))
  const actions = add(main, 'div')
  actions.className = 'actions'
  add(actions, 'button', t('printAction')).addEventListener('click', () => view.print())
  add(actions, 'p', t('closePrint'))
  if (entries.length) {
    add(main, 'h2', t('personal'))
    const list = add(main, 'ul')
    for (const entry of entries) {
      const line = add(list, 'li')
      add(line, 'strong', entry.title)
      add(line, 'div', [t(entry.category), formatPortfolioMonth(entry.month), t(entry.state === 'verified' ? 'verified' : 'recordSource')].join(' · '))
    }
  }
  if (contributions.length) {
    add(main, 'h2', t('hub'))
    const list = add(main, 'ul')
    for (const contribution of contributions) {
      add(list, 'li', [portfolioProgram(contribution.program), formatPortfolioMonth(contribution.month), ...portfolioHighlights(contribution)].join(' · '))
    }
  }
  return true
}

export default function PortfolioPrint({ entries, contributions, onClose }: {
  entries: PortfolioEntry[]
  contributions: PortfolioContribution[]
  onClose: () => void
}) {
  const [selected, setSelected] = useState<string[]>([])
  const [includeHub, setIncludeHub] = useState(false)
  const [blocked, setBlocked] = useState(false)
  return <Dialog title={t('print')} onClose={onClose} className="portfolio-dialog">
    <p>{t('printHelp')}</p>
    {entries.length > 0 && <fieldset className="portfolio-print-options">
      <legend>{t('selectEntry')}</legend>
      {entries.map(item => <label key={item.id}>
        <input type="checkbox" checked={selected.includes(item.id)} onChange={event => {
          setSelected(event.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))
        }}/>
        <span>{item.title}</span>
      </label>)}
    </fieldset>}
    {contributions.length > 0 && <label className="portfolio-print-toggle">
      <input type="checkbox" checked={includeHub} onChange={event => setIncludeHub(event.target.checked)}/>
      <span>{t('includeHub')}</span>
    </label>}
    {blocked && <p role="alert" className="error">{t('blockedPopup')}</p>}
    <div className="portfolio-dialog-actions">
      <button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button>
      <button type="button" className="primary" disabled={!selected.length && !includeHub} onClick={() => {
        if (openPrint(entries.filter(item => selected.includes(item.id)), includeHub ? contributions : [])) onClose()
        else setBlocked(true)
      }}><Printer size={17} aria-hidden="true"/>{t('openPrint')}</button>
    </div>
  </Dialog>
}
