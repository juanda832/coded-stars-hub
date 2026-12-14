'use client'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useCallback, useEffect, useState } from 'react'
import { BadgeCheck, CalendarDays, FileText, LockKeyhole, Plus, Printer } from 'lucide-react'
import { portfolioCategories, type PortfolioCategory, type PortfolioContribution, type PortfolioEntry, type SharedPortfolioEntry } from '@/lib/portfolio'
import type { Role } from '@/lib/types'
import Dialog from './Dialog'
import { isPortfolioCopyKey, portfolioText as t, type PortfolioCopyKey } from './Portfolio.copy'
import PortfolioPrint, { formatPortfolioMonth, portfolioHighlights, portfolioProgram } from './PortfolioPrint'
import './Portfolio.css'

type View = { role: 'star'; entries: PortfolioEntry[]; contributions: PortfolioContribution[] }
  | { role: 'admin'; reviews: SharedPortfolioEntry[] }
type Save = (body: Record<string, unknown>, notice: PortfolioCopyKey) => Promise<boolean>
type EntryAction = 'share' | 'unshare' | 'delete'

class PortfolioRequestError extends Error {
  constructor(public code: PortfolioCopyKey) { super(code) }
}

async function request(body?: Record<string, unknown>, signal?: AbortSignal): Promise<View> {
  const response = await workspaceFetch('/api/portfolio', {
    cache: 'no-store',
    signal,
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  })
  const result = await response.json()
  if (!response.ok) throw new PortfolioRequestError(typeof result.error === 'string' && isPortfolioCopyKey(result.error)
    ? result.error : 'portfolio_unavailable')
  return result as View
}

function EntryEditor({ entry, busy, error, onClose, save }: {
  entry?: PortfolioEntry
  busy: boolean
  error?: PortfolioCopyKey
  onClose: () => void
  save: Save
}) {
  const [id] = useState(() => entry?.id ?? crypto.randomUUID())
  const [category, setCategory] = useState<PortfolioCategory>(entry?.category ?? 'experience')
  const [title, setTitle] = useState(entry?.title ?? '')
  const [description, setDescription] = useState(entry?.description ?? '')
  const [month, setMonth] = useState(entry?.month ?? '')
  return <Dialog title={t(entry ? 'modify' : 'add')} onClose={onClose} className="portfolio-dialog">
    <form className="portfolio-form" onSubmit={async event => {
      event.preventDefault()
      if (await save({ action: 'save', id, version: entry?.version ?? 0, category, title, description, month }, 'saved')) onClose()
    }}>
      <div className="portfolio-fields">
        <label className="field-label">{t('category')}
          <select className="input" value={category} onChange={event => setCategory(event.target.value as PortfolioCategory)}>
            {portfolioCategories.map(value => <option key={value} value={value}>{t(value)}</option>)}
          </select>
        </label>
        <label className="field-label">{t('month')}
          <input className="input" type="month" min="1900-01" max="2099-12" value={month} onChange={event => setMonth(event.target.value)}/>
        </label>
      </div>
      <label className="field-label">{t('title')}
        <input className="input" required minLength={3} maxLength={100} value={title} onChange={event => setTitle(event.target.value)}/>
      </label>
      <label className="field-label">{t('description')}
        <textarea className="input" maxLength={900} rows={4} value={description} onChange={event => setDescription(event.target.value)}/>
      </label>
      {entry && entry.state !== 'private' && <p className="subtle-copy">{t('editRevokes')}</p>}
      {error && <p className="error" role="alert">{t(error)}</p>}
      <div className="portfolio-dialog-actions">
        <button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button>
        <button className="primary" disabled={busy}>{t('save')}</button>
      </div>
    </form>
  </Dialog>
}

const actionCopy = {
  share: { label: 'share', detail: 'shareReason', notice: 'shared' },
  unshare: { label: 'unshare', detail: 'unshareReason', notice: 'unshared' },
  delete: { label: 'remove', detail: 'removeReason', notice: 'removed' },
} as const

function EntryConfirmation({ entry, action, busy, error, onClose, save }: {
  entry: PortfolioEntry
  action: EntryAction
  busy: boolean
  error?: PortfolioCopyKey
  onClose: () => void
  save: Save
}) {
  const copy = actionCopy[action]
  return <Dialog title={t(copy.label)} onClose={onClose} className="portfolio-dialog">
    <p>{t(copy.detail)}</p>
    <p className="portfolio-confirm-title">{entry.title}</p>
    {error && <p className="error" role="alert">{t(error)}</p>}
    <div className="portfolio-dialog-actions">
      <button type="button" className="secondary-button" onClick={onClose}>{t('cancel')}</button>
      <button type="button" className="primary" disabled={busy} onClick={async () => {
        if (await save({ action, id: entry.id, version: entry.version }, copy.notice)) onClose()
      }}>{t(copy.label)}</button>
    </div>
  </Dialog>
}

function ContributionList({ entries }: { entries: PortfolioContribution[] }) {
  const attended = entries.filter(entry => entry.attendance === 'recorded').length
  const testified = entries.filter(entry => entry.testimony === 'recorded').length
  const validated = entries.filter(entry => entry.validated).length
  const metrics = [[attended, 'attendanceMetric'], [testified, 'testimonyMetric'], [validated, 'checkedMetric']] as const
  return <>
    {(attended > 0 || testified > 0 || validated > 0) && <section className="portfolio-progress" aria-labelledby="portfolio-progress">
      <h2 id="portfolio-progress">{t('milestones')}</h2>
      <dl>{metrics.filter(([value]) => value > 0).map(([value, key]) => <div key={key}>
        <dt>{t(key)}</dt><dd>{value}</dd>
      </div>)}</dl>
    </section>}
    <section className="portfolio-block" aria-labelledby="portfolio-jdp">
      <h2 id="portfolio-jdp">{t('hub')}</h2>
      <p>{t('hubDescription')}</p>
      {entries.length ? <ol className="portfolio-timeline">{entries.map(item => <li className="portfolio-card" key={item.id}>
        <div className="portfolio-entry-heading">
          <div>
            <p className="portfolio-source">{t('hubSource')} <span aria-hidden="true">·</span> {formatPortfolioMonth(item.month)}</p>
            <h3>{portfolioProgram(item.program)}</h3>
          </div>
          <CalendarDays size={22} aria-hidden="true"/>
        </div>
        <ul className="portfolio-signals">{portfolioHighlights(item).map(label => <li key={label}>{label}</li>)}</ul>
      </li>)}</ol> : <p className="portfolio-empty">{t('noHub')}</p>}
    </section>
  </>
}

function PortfolioStar({ data, save, busy, error, clearError }: {
  data: Extract<View, { role: 'star' }>
  busy: boolean
  save: Save
  error?: PortfolioCopyKey
  clearError: () => void
}) {
  const [edit, setEdit] = useState<PortfolioEntry | 'new'>()
  const [confirmation, setConfirmation] = useState<{ entry: PortfolioEntry; action: EntryAction }>()
  const [print, setPrint] = useState(false)
  const empty = !data.entries.length && !data.contributions.length

  return <>
    <div className="portfolio-hero portfolio-illustrated">
      <div>
        <h1>{t('heading')}</h1>
        <p>{t('introduction')}</p>
        <div className="portfolio-privacy"><LockKeyhole size={17} aria-hidden="true"/>{t('privacy')}</div>
      </div>
      <div className="portfolio-header-actions">
        <button type="button" className="primary" onClick={() => { clearError(); setEdit('new') }}><Plus size={18} aria-hidden="true"/>{t('add')}</button>
        {!empty && <button type="button" className="secondary-button" onClick={() => setPrint(true)}><Printer size={17} aria-hidden="true"/>{t('print')}</button>}
      </div>
      <SectionPhoto scene="orbit" focus="68% 50%"/>
    </div>
    <ContributionList entries={data.contributions}/>
    <section className="portfolio-block" aria-labelledby="portfolio-personal">
      <h2 id="portfolio-personal">{t('personal')}</h2>
      {data.entries.length ? <ol className="portfolio-timeline">{data.entries.map(entry => <li className="portfolio-card" key={entry.id}>
        <div className="portfolio-entry-heading">
          <div>
            <p className="portfolio-source">{t(entry.category)} <span aria-hidden="true">·</span> {formatPortfolioMonth(entry.month)}</p>
            <h3>{entry.title}</h3>
          </div>
          <span className={'portfolio-badge '+entry.state}>{entry.state === 'verified' && <BadgeCheck size={15} aria-hidden="true"/>}{t(entry.state)}</span>
        </div>
        {entry.description && <p className="portfolio-note">{entry.description}</p>}
        <p className="portfolio-source">{t('recordSource')}</p>
        <div className="portfolio-card-actions">
          <button type="button" className="secondary-button" onClick={() => { clearError(); setEdit(entry) }}>{t('edit')}</button>
          <button type="button" className="secondary-button" onClick={() => {
            clearError()
            setConfirmation({ entry, action: entry.state === 'private' ? 'share' : 'unshare' })
          }}>{t(entry.state === 'private' ? 'share' : 'unshare')}</button>
          <button type="button" className="text-link" onClick={() => { clearError(); setConfirmation({ entry, action: 'delete' }) }}>{t('remove')}</button>
        </div>
      </li>)}</ol> : <p className="portfolio-empty"><FileText size={20} aria-hidden="true"/>{t('noPersonal')}</p>}
    </section>
    {edit && <EntryEditor entry={edit === 'new' ? undefined : edit} onClose={() => setEdit(undefined)} save={save} busy={busy} error={error}/>}
    {confirmation && <EntryConfirmation {...confirmation} onClose={() => setConfirmation(undefined)} save={save} busy={busy} error={error}/>}
    {print && <PortfolioPrint entries={data.entries} contributions={data.contributions} onClose={() => setPrint(false)}/>}
  </>
}

function PortfolioAdmin({ reviews, busy, error, save, clearError, checkAccess }: {
  reviews: SharedPortfolioEntry[]
  busy: boolean
  error?: PortfolioCopyKey
  save: Save
  clearError: () => void
  checkAccess: (key: string) => Promise<boolean>
}) {
  const [all, setAll] = useState(false)
  const [active, setActive] = useState<string>()
  const review = reviews.find(item => item.reviewKey === active)
  const shown = all ? reviews : reviews.filter(item => item.state === 'pending')
  return <>
    <div className="portfolio-hero">
      <div><h1>{t('adminHeading')}</h1><p>{t('adminDescription')}</p></div>
    </div>
    <div className="application-tabs">
      <button type="button" aria-pressed={!all} onClick={() => setAll(false)}>{t('awaiting')} <span>{reviews.filter(item => item.state === 'pending').length}</span></button>
      <button type="button" aria-pressed={all} onClick={() => setAll(true)}>{t('all')} <span>{reviews.length}</span></button>
    </div>
    {shown.length ? <ul className="portfolio-timeline">{shown.map(item => <li className="portfolio-card" key={item.reviewKey}>
      <div className="portfolio-entry-heading">
        <div><p className="portfolio-source">{item.ownerName} <span aria-hidden="true">·</span> {t(item.category)}</p><h2>{item.title}</h2></div>
        <span className={'portfolio-badge '+item.state}>{t(item.state)}</span>
      </div>
      <div className="portfolio-card-actions">
        <button type="button" className="secondary-button" onClick={async () => {
          clearError()
          if (await checkAccess(item.reviewKey)) setActive(item.reviewKey)
        }}>{t('review')}</button>
      </div>
    </li>)}</ul> : <p className="portfolio-empty">{t('emptyReview')}</p>}
    {review && <Dialog title={review.title} onClose={() => setActive(undefined)} className="portfolio-dialog">
      <p className="portfolio-source">{review.ownerName} <span aria-hidden="true">·</span> {t(review.category)} <span aria-hidden="true">·</span> {formatPortfolioMonth(review.month)}</p>
      <p className="portfolio-note">{review.description || t('noDescription')}</p>
      {error && <p className="error" role="alert">{t(error)}</p>}
      {review.state === 'pending' ? <>
        <p>{t('approveHelp')}</p>
        <div className="portfolio-dialog-actions">
          <button type="button" className="secondary-button" disabled={busy} onClick={async () => {
            if (await save({ action: 'review', decision: 'changes_requested', reviewKey: review.reviewKey, version: review.version }, 'reviewSaved')) setActive(undefined)
          }}>{t('returnEntry')}</button>
          <button type="button" className="primary" disabled={busy} onClick={async () => {
            if (await save({ action: 'review', decision: 'verified', reviewKey: review.reviewKey, version: review.version }, 'reviewSaved')) setActive(undefined)
          }}>{t('approve')}</button>
        </div>
      </> : <span className={'portfolio-badge '+review.state}>{t(review.state)}</span>}
    </Dialog>}
  </>
}

export default function Portfolio({ role }: { role: Role }) {
  const [data, setData] = useState<View>()
  const [loadError, setLoadError] = useState<PortfolioCopyKey>()
  const [error, setError] = useState<PortfolioCopyKey>()
  const [notice, setNotice] = useState<PortfolioCopyKey>()
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoadError(undefined)
    try {
      const view = await request(undefined, signal)
      if (!signal?.aborted) setData(view)
      return view
    } catch (reason) {
      if (!signal?.aborted) setLoadError(reason instanceof PortfolioRequestError ? reason.code : 'portfolio_unavailable')
    }
  }, [])
  useEffect(() => {
    const abort = new AbortController()
    void load(abort.signal)
    return () => abort.abort()
  }, [load, role])

  async function checkAccess(key: string) {
    const view = await load()
    if (view?.role !== 'admin') return false
    if (view.reviews.some(item => item.reviewKey === key)) return true
    setError('entry_unavailable')
    return false
  }

  function clearError() { setError(undefined); setNotice(undefined) }

  async function save(body: Record<string, unknown>, success: PortfolioCopyKey) {
    clearError()
    if (!navigator.onLine) {
      setError('offline')
      return false
    }
    setBusy(true)
    try {
      setData(await request(body))
      setNotice(success)
      return true
    } catch (reason) {
      setError(reason instanceof PortfolioRequestError ? reason.code : 'portfolio_unavailable')
      return false
    } finally {
      setBusy(false)
    }
  }

  if (!data || data.role !== role) return <div className="portfolio"><h1>{t(role === 'admin' ? 'adminHeading' : 'heading')}</h1>
    {loadError ? <>
      <p role="alert">{t(loadError)}</p>
      <button type="button" className="secondary-button" onClick={() => void load()}>{t('retry')}</button>
    </> : <p role="status">{t('loading')}</p>}
  </div>

  return <div className="portfolio" aria-busy={busy}>
    {notice && <p role="status" className="portfolio-notice">{t(notice)}</p>}
    {loadError && <p role="alert" className="error">{t(loadError)}</p>}
    {error === 'entry_unavailable' && <p role="alert" className="error">{t(error)}</p>}
    {(error === 'entry_conflict' || error === 'entry_unavailable') && <button type="button" className="secondary-button" onClick={() => {
      clearError()
      void load()
    }}>{t('retry')}</button>}
    {data.role === 'admin' ? <PortfolioAdmin reviews={data.reviews} busy={busy} error={error} save={save} clearError={clearError} checkAccess={checkAccess}/>
      : <PortfolioStar data={data} busy={busy} error={error} save={save} clearError={clearError}/>}
  </div>
}
