import { WorkflowError } from './workflow-error.ts'
import type { Role } from './types.ts'

export const surveyTopics = ['workshop', 'jdp', 'training', 'international', 'hub', 'other'] as const
export type SurveyTopic = typeof surveyTopics[number]
export type SurveyAudience = 'star' | 'host' | 'all'
export type SurveyPrivacy = 'confidential' | 'identified'
export type SurveyStatus = 'draft' | 'published' | 'closed' | 'archived'
export type SurveyQuestion = { prompt: string; kind: 'choice' | 'multiple' | 'scale' | 'text'; options: string[] }
export type SurveyAnswer = number | number[] | string
export type Survey = {
  id: string; version: number; title: string; description: string; topic: SurveyTopic
  audience: SurveyAudience; privacy: SurveyPrivacy; opensAt: string; closesAt: string
  status: SurveyStatus; questions: SurveyQuestion[]; updatedAt: string; publishedAt?: string
}
export type SurveyAggregate = { total: number; questions: { counts: number[]; comments: Record<string, number> }[] }
export type SurveyResults = {
  total: number | null; withheld: boolean; questions: { counts: number[]; comments: { text: string; count: number }[] }[]
}
export type SurveyView = Survey & { phase: 'draft' | 'upcoming' | 'open' | 'closed' | 'archived'; answered?: boolean; responseTotal?: number | null; result?: SurveyResults }

export const minimumSurveyCohort = 5

function text(value: unknown, min: number, max: number) {
  if (typeof value !== 'string') throw new WorkflowError('invalid_survey')
  const normalized = value.trim()
  if (normalized.length < min || normalized.length > max) throw new WorkflowError('invalid_survey')
  return normalized
}

function oneOf<T extends string>(values: readonly T[], value: unknown): T {
  if (typeof value !== 'string' || !values.includes(value as T)) throw new WorkflowError('invalid_survey')
  return value as T
}

/** Dates must include an explicit UTC offset. The client converts its local datetime to UTC. */
export function surveyDate(value: unknown): string {
  if (typeof value !== 'string' || !/^20\d{2}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)) throw new WorkflowError('invalid_survey')
  const parsed = new Date(value)
  if (!Number.isFinite(parsed.getTime())) throw new WorkflowError('invalid_survey')
  const canonical = parsed.toISOString()
  if (canonical.replace('.000Z', 'Z') !== value.replace('.000Z', 'Z')) throw new WorkflowError('invalid_survey')
  return canonical
}

export function surveyDraft(body: Record<string, unknown>): Omit<Survey, 'id' | 'version' | 'status' | 'updatedAt' | 'publishedAt'> {
  const opensAt = surveyDate(body.opensAt), closesAt = surveyDate(body.closesAt)
  if (closesAt <= opensAt || Date.parse(closesAt) - Date.parse(opensAt) > 366 * 86400000) throw new WorkflowError('invalid_survey')
  if (!Array.isArray(body.questions) || body.questions.length < 1 || body.questions.length > 8) throw new WorkflowError('invalid_survey')
  const questions = body.questions.map(question => {
    if (!question || typeof question !== 'object' || Array.isArray(question)) throw new WorkflowError('invalid_survey')
    const kind = oneOf(['choice', 'multiple', 'scale', 'text'] as const, question.kind)
    const prompt = text(question.prompt, 3, 220)
    let options: string[] = []
    if (kind === 'choice' || kind === 'multiple') {
      if (!Array.isArray(question.options) || question.options.length < 2 || question.options.length > 8) throw new WorkflowError('invalid_survey')
      options = question.options.map((option: unknown) => text(option, 1, 80))
      if (new Set(options.map(option => option.toLocaleLowerCase())).size !== options.length) throw new WorkflowError('invalid_survey')
    }
    return { prompt, kind, options }
  })
  return {
    title: text(body.title, 3, 110), description: text(body.description, 0, 500), questions, opensAt, closesAt,
    topic: oneOf(surveyTopics, body.topic), audience: oneOf(['star', 'host', 'all'] as const, body.audience),
    privacy: oneOf(['confidential', 'identified'] as const, body.privacy),
  }
}

export function surveyPhase(survey: Survey, now = new Date().toISOString()): SurveyView['phase'] {
  if (survey.status !== 'published') return survey.status
  return now < survey.opensAt ? 'upcoming' : now < survey.closesAt ? 'open' : 'closed'
}
export function surveyVisible(survey: Survey, role: Role) {
  return role === 'admin' || (survey.status !== 'draft' && survey.status !== 'archived' && (survey.audience === 'all' || survey.audience === role))
}

/** Reject obvious contact details in free text. The warning also asks the respondent to leave names out. */
export function safeSurveyComment(value: unknown) {
  if (typeof value !== 'string') throw new WorkflowError('invalid_answer')
  const normalized = value.trim()
  if (normalized.length > 280 || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|https?:|www\.|(?:\+?\d[\s.()-]*){7,}|(?:^|\s)@[a-z\d_.]+/i.test(normalized)) {
    throw new WorkflowError('invalid_comment')
  }
  return normalized
}

export function surveyAnswers(survey: Survey, input: unknown): SurveyAnswer[] {
  if (!Array.isArray(input) || input.length !== survey.questions.length) throw new WorkflowError('invalid_answer')
  return survey.questions.map((question, i) => {
    const answer = input[i]
    if (question.kind === 'text') return safeSurveyComment(answer)
    if (question.kind === 'multiple') {
      if (!Array.isArray(answer) || answer.length < 1 || answer.length > question.options.length || new Set(answer).size !== answer.length ||
          answer.some(item => !Number.isInteger(item) || item < 0 || item >= question.options.length)) throw new WorkflowError('invalid_answer')
      return [...answer].sort((a, b) => a - b) as number[]
    }
    const from = question.kind === 'scale' ? 1 : 0
    const to = question.kind === 'scale' ? 5 : question.options.length - 1
    if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < from || answer > to) throw new WorkflowError('invalid_answer')
    return answer
  })
}

export function emptySurveyAggregate(survey: Survey): SurveyAggregate {
  return {
    total: 0,
    questions: survey.questions.map(question => ({
      counts: Array(question.kind === 'scale' ? 5 : question.options.length).fill(0) as number[],
      comments: Object.create(null) as Record<string, number>,
    })),
  }
}

export function countSurveyAnswers(survey: Survey, aggregate: SurveyAggregate, answers: SurveyAnswer[]): SurveyAggregate {
  return { total: aggregate.total + 1, questions: aggregate.questions.map((values, i) => {
    const question = survey.questions[i]
    const counts = [...values.counts], comments = { ...values.comments }
    const answer = answers[i]
    if (question.kind === 'text') {
      if (answer) {
        // A null-prototype copy keeps "__proto__" and similar user strings as ordinary keys.
        const safe = Object.assign(Object.create(null) as Record<string, number>, comments)
        safe[String(answer)] = (safe[String(answer)] || 0) + 1
        return { counts, comments: safe }
      }
    } else if (question.kind === 'multiple') {
      for (const index of answer as number[]) counts[index]++
    } else counts[(answer as number) - (question.kind === 'scale' ? 1 : 0)]++
    return { counts, comments }
  }) }
}

export function surveyResults(survey: Survey, aggregate: SurveyAggregate, now = new Date().toISOString()): SurveyResults {
  const closed = surveyPhase(survey, now) === 'closed' || survey.status === 'archived'
  // Delay all confidential breakdowns until the complete cohort is closed. A coordinator
  // cannot infer individual choices by polling while a new respondent participates.
  const total = survey.privacy === 'identified' || closed ? aggregate.total : null
  const withheld = !closed || aggregate.total < minimumSurveyCohort
  return { total, withheld, questions: withheld ? [] : aggregate.questions.map(({ counts, comments }) => ({
    counts,
    comments: Object.entries(comments).sort(([a], [b]) => a.localeCompare(b)).map(([text, count]) => ({ text, count })),
  })) }
}

export function surveyCSV(rows: Array<Array<string | number>>) {
  return rows.map(row => row.map(value => {
    let escaped = String(value)
    if (/^[\s\uFEFF]*[=+\-@]/.test(escaped) || /^[\t\r\n]/.test(escaped)) escaped = "'" + escaped
    return '"' + escaped.replaceAll('"', '""') + '"'
  }).join(',')).join('\r\n')
}
