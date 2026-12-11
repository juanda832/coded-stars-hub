import 'server-only'
import { createHash } from 'node:crypto'
import { execute, queryOne } from './database'
import { records, registrations, saveRecord } from './store'
import { portfolioContributions, portfolioDraft, sortPortfolioEntries } from './portfolio'
import type { PortfolioEntry, SharedPortfolioEntry } from './portfolio'
import type { Meeting, MeetingReport, ReportReview, User } from './types'
import { WorkflowError } from './workflow-error'

const entryCollection = 'star_portfolio'
const reviewCollection = 'star_portfolio_review'
const maxEntries = 100

type ReviewRecord = SharedPortfolioEntry & { ownerId: string }

function entryId(value: unknown) {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)) {
    throw new WorkflowError('invalid_entry')
  }
  return value
}

function reviewKey(userId: string, id: string) {
  return createHash('sha256').update(JSON.stringify([userId, id])).digest('base64url')
}

async function ownEntries(userId: string): Promise<PortfolioEntry[]> {
  const row = await queryOne('SELECT json FROM records WHERE collection=? AND id=?', entryCollection, userId)
  return row ? JSON.parse(String(row.json)) as PortfolioEntry[] : []
}

async function storeEntries(userId: string, entries: PortfolioEntry[]) {
  if (entries.length) await saveRecord(entryCollection, userId, entries)
  else await execute('DELETE FROM records WHERE collection=? AND id=?', entryCollection, userId)
}

function assertVersion(entry: PortfolioEntry, input: unknown) {
  if (entry.version !== input) throw new WorkflowError('entry_conflict', 409)
}

export async function portfolioFor(user: User) {
  if (user.role === 'admin') {
    const reviews = (await records<ReviewRecord>(reviewCollection)).map(({ ownerId, ...shared }) => shared)
    return { role: 'admin' as const, reviews: sortPortfolioEntries(reviews) }
  }
  if (user.role !== 'star') throw new WorkflowError('portfolio_forbidden', 403)
  const [entries, meetings, applications, reports, reviews] = await Promise.all([
    ownEntries(user.id), records<Meeting>('meetings'), registrations(),
    records<MeetingReport>('reports'), records<ReportReview>('report_reviews'),
  ])
  return {
    role: 'star' as const, entries: sortPortfolioEntries(entries),
    contributions: portfolioContributions(user.id, meetings, applications, reports, reviews),
  }
}

async function saveReview(user: User, body: Record<string, unknown>) {
  if (user.role !== 'admin') throw new WorkflowError('portfolio_forbidden', 403)
  if (typeof body.reviewKey !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(body.reviewKey) ||
    (body.decision !== 'verified' && body.decision !== 'changes_requested')) throw new WorkflowError('invalid_entry')
  const row = await queryOne('SELECT json FROM records WHERE collection=? AND id=?', reviewCollection, body.reviewKey)
  if (!row) throw new WorkflowError('entry_unavailable', 404)
  const record = JSON.parse(String(row.json)) as ReviewRecord
  const entries = await ownEntries(record.ownerId)
  const entry = entries.find(item => item.id === record.id)
  if (!entry) throw new WorkflowError('entry_unavailable', 404)
  assertVersion(entry, body.version)
  if (entry.state !== 'pending') throw new WorkflowError('entry_conflict', 409)
  const next: PortfolioEntry = { ...entry, state: body.decision, version: entry.version + 1, updatedAt: new Date().toISOString() }
  await storeEntries(record.ownerId, entries.map(item => item.id === next.id ? next : item))
  await saveRecord(reviewCollection, record.reviewKey, { ...record, ...next })
}

export async function changePortfolio(user: User, body: Record<string, unknown>) {
  if (body.action === 'review') return saveReview(user, body)
  if (user.role !== 'star') throw new WorkflowError('portfolio_forbidden', 403)

  const id = entryId(body.id)
  const entries = await ownEntries(user.id)
  const entry = entries.find(item => item.id === id)
  const key = reviewKey(user.id, id)
  const time = new Date().toISOString()

  if (body.action === 'save' && !entry) {
    if (body.version !== 0) throw new WorkflowError('entry_unavailable', 404)
    if (entries.length >= maxEntries) throw new WorkflowError('portfolio_full')
    await storeEntries(user.id, [...entries, { ...portfolioDraft(body), id, state: 'private', version: 1, updatedAt: time }])
    return
  }

  if (!entry) throw new WorkflowError('entry_unavailable', 404)
  const next = { ...entry, version: entry.version + 1, updatedAt: time }
  if (body.action === 'save') {
    const draft = portfolioDraft(body)
    if (entry.title === draft.title && entry.description === draft.description &&
        entry.month === draft.month && entry.category === draft.category) return
    assertVersion(entry, body.version)
    await storeEntries(user.id, entries.map(item => item.id === id ? { ...next, ...draft, state: 'private' } : item))
    await execute('DELETE FROM records WHERE collection=? AND id=?', reviewCollection, key)
    return
  }

  assertVersion(entry, body.version)
  if (body.action === 'delete') {
    await storeEntries(user.id, entries.filter(item => item.id !== id))
    await execute('DELETE FROM records WHERE collection=? AND id=?', reviewCollection, key)
    return
  }
  if (body.action === 'unshare') {
    await storeEntries(user.id, entries.map(item => item.id === id ? { ...next, state: 'private' } : item))
    await execute('DELETE FROM records WHERE collection=? AND id=?', reviewCollection, key)
    return
  }
  if (body.action === 'share' && entry.state === 'private') {
    const shared: ReviewRecord = { ...next, state: 'pending', reviewKey: key, ownerId: user.id, ownerName: user.name }
    await storeEntries(user.id, entries.map(item => item.id === id ? { ...next, state: 'pending' } : item))
    await saveRecord(reviewCollection, key, shared)
    return
  }
  throw new WorkflowError('invalid_entry')
}
