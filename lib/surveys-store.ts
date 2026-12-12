import 'server-only'
import { createHash, randomUUID } from 'node:crypto'
import { query, queryOne } from './database'
import { records, saveRecord } from './store'
import { countSurveyAnswers, emptySurveyAggregate, surveyAnswers, surveyDraft, surveyPhase, surveyResults, surveyVisible } from './surveys'
import type { Survey, SurveyAggregate } from './surveys'
import type { User } from './types'
import { WorkflowError } from './workflow-error'

type StoredSurvey = Survey & { responseCount: number }
const surveysCollection = 'academy_surveys'
const receiptsCollection = 'academy_survey_receipts'
const aggregatesCollection = 'academy_survey_aggregates'
const maxSurveys = 150
const maxResponses = 1500

function receiptKey(surveyId: string, userId: string) {
  // The receipt is independent of the aggregate. Confidential responses never store a
  // per-respondent ballot or response timestamp, and receipts aren't returned to admins.
  return createHash('sha256').update(JSON.stringify([surveyId, userId])).digest('base64url')
}
async function hasAnswered(surveyId: string, userId: string) {
  return Boolean(await queryOne('SELECT id FROM records WHERE collection=? AND id=?', receiptsCollection, receiptKey(surveyId, userId)))
}

function surveyId(value: unknown) {
  if (typeof value !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)) throw new WorkflowError('invalid_survey')
  return value
}

async function readAggregate(survey: Survey) {
  const row = await queryOne('SELECT json FROM records WHERE collection=? AND id=?', aggregatesCollection, survey.id)
  return row ? JSON.parse(String(row.json)) as SurveyAggregate : emptySurveyAggregate(survey)
}

export async function surveysFor(user: User, details?: string | null) {
  const items = (await records<StoredSurvey>(surveysCollection)).filter(survey => surveyVisible(survey, user.role))
  const now = new Date().toISOString()
  const keys = user.role === 'admin' ? [] : items.map(survey => receiptKey(survey.id, user.id))
  const received = new Set(keys.length ? (await query(
    'SELECT id FROM records WHERE collection=? AND id IN (' + keys.map(() => '?').join(',') + ')', receiptsCollection, ...keys,
  )).map(row => row.id) : [])
  const list = await Promise.all(items.map(async ({ responseCount, ...survey }) => {
    const phase = surveyPhase(survey, now)
    return user.role === 'admin'
      ? { ...survey, phase, responseTotal: survey.privacy === 'identified' || phase === 'closed' || phase === 'archived' ? responseCount : null,
        ...(details === survey.id ? { result: surveyResults(survey, await readAggregate(survey), now) } : {}) }
      : { ...survey, phase, answered: received.has(receiptKey(survey.id, user.id)) }
  }))
  return { role: user.role, items: list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }
}

export async function changeSurvey(user: User, body: Record<string, unknown>) {
  const id = surveyId(body.id)
  const items = await records<StoredSurvey>(surveysCollection)
  const current = items.find(item => item.id === id)
  const now = new Date().toISOString()

  if (body.action === 'respond') {
    if (user.role === 'admin' || !current || !surveyVisible(current, user.role)) throw new WorkflowError('survey_unavailable', 404)
    if (surveyPhase(current, now) !== 'open' || body.version !== current.version) throw new WorkflowError('survey_conflict', 409)
    if (current.responseCount >= maxResponses) throw new WorkflowError('survey_full', 409)
    if (await hasAnswered(id, user.id)) throw new WorkflowError('already_answered', 409)
    if (current.questions.some(question => question.kind === 'text') && body.acceptText !== true) throw new WorkflowError('text_consent_required')
    const answers = surveyAnswers(current, body.answers)
    const aggregate = countSurveyAnswers(current, await readAggregate(current), answers)
    await saveRecord(aggregatesCollection, id, aggregate)
    await saveRecord(surveysCollection, id, { ...current, responseCount: aggregate.total })
    // Identified mode retains the account alongside its answers (never included in GET
    // or aggregate exports). Confidential mode stores only an opaque participation receipt.
    await saveRecord(receiptsCollection, receiptKey(id, user.id), current.privacy === 'identified'
      ? { surveyId: id, userId: user.id, answers } : { surveyId: id, received: true })
    return
  }

  if (user.role !== 'admin') throw new WorkflowError('survey_forbidden', 403)
  if (!current) {
    if (body.action !== 'save' || body.version !== 0) throw new WorkflowError('survey_unavailable', 404)
    if (items.length >= maxSurveys) throw new WorkflowError('survey_full', 409)
    const survey: Survey = { ...surveyDraft(body), id, version: 1, updatedAt: now, status: 'draft' }
    await saveRecord(surveysCollection, id, { ...survey, responseCount: 0 })
    return
  }
  if (body.version !== current.version) throw new WorkflowError('survey_conflict', 409)
  const next = { ...current, version: current.version + 1, updatedAt: now }
  const phase = surveyPhase(current, now)
  if (body.action === 'save' && phase === 'draft') {
    const survey = { ...next, ...surveyDraft(body) }
    await saveRecord(surveysCollection, id, { ...survey, responseCount: 0 })
  } else if (body.action === 'publish' && phase === 'draft' && current.closesAt > now) {
    await saveRecord(surveysCollection, id, { ...next, status: 'published', publishedAt: now })
  } else if (body.action === 'close' && (phase === 'open' || phase === 'upcoming')) {
    await saveRecord(surveysCollection, id, { ...next, status: 'closed' })
  } else if (body.action === 'archive' && (phase === 'draft' || phase === 'closed')) {
    await saveRecord(surveysCollection, id, { ...next, status: 'archived' })
  } else throw new WorkflowError('survey_conflict', 409)
}

/** Aggregates grouped by opening date, [fromISO, toISO); no individual identities. */
export async function surveyReport(fromISO: string, toISO: string) {
  const items = (await records<StoredSurvey>(surveysCollection)).filter(item => Boolean(item.publishedAt) && item.opensAt >= fromISO && item.opensAt < toISO)
  const closed = items.filter(item => ['closed','archived'].includes(surveyPhase(item)))
  return { surveys: items.length, closed: closed.length, responses: closed.reduce((count, item) => count + item.responseCount, 0) }
}
