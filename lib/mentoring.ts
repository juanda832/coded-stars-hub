import { WorkflowError } from './workflow-error.ts'

export const mentorAreas = ['programming','ai','engineering','entrepreneurship','leadership','research','competitions','academics'] as const
export const mentorModalities = ['online','onsite','hybrid'] as const
export const mentoringDurations = [15,30,45,60,90] as const
export type MentorArea = typeof mentorAreas[number]
export type MentorModality = typeof mentorModalities[number]
export type Mentor = { id: string; version: number; number: number; area: MentorArea; modality: MentorModality; availability: string; status: 'active' | 'archived' }
export type MentoringStatus = 'requested' | 'confirmed' | 'declined' | 'withdrawn' | 'cancelled' | 'completed'
export type MentoringRequest = {
  id: string; version: number; mentorId: string; starId: string; objective: string; status: MentoringStatus; createdAt: string; updatedAt: string
  startsAt?: string; durationMinutes?: number; agenda?: string; result?: string; evaluation?: { rating: number; comment: string }
}
export type MentoringRequestView = Omit<MentoringRequest,'starId'> & { starName?: string }
export type MentoringView = { enabled: boolean; mentors: Mentor[]; requests: MentoringRequestView[] }

function pick<T extends string>(values: readonly T[], value: unknown): T {
  if (typeof value !== 'string' || !values.includes(value as T)) throw new WorkflowError('invalid_mentor')
  return value as T
}

/** All mentor data are mock data. No contact channels, identifiers or external links accepted. */
export function mentorText(value: unknown, min: number, max: number): string {
  if (typeof value !== 'string') throw new WorkflowError('invalid_mentor')
  const text = value.trim()
  if (text.length < min || text.length > max) throw new WorkflowError('invalid_mentor')
  if (/@|https?:|www\.|(?:\+?\d[\s.()-]*){7,}|\b[a-z\d-]+\.(?:com|org|net|me|io|app|us|edu|gg|co)\b/i.test(text)) throw new WorkflowError('mentor_private_text')
  return text
}

export function mentorDraft(input: Record<string,unknown>) {
  return { area: pick(mentorAreas,input.area), modality: pick(mentorModalities,input.modality), availability: mentorText(input.availability,3,160) }
}
export function mentoringSchedule(input: Record<string,unknown>, now = Date.now()) {
  if (typeof input.startsAt !== 'string' || !/^20\d{2}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(input.startsAt)) throw new WorkflowError('invalid_mentor')
  const start = new Date(input.startsAt)
  if (!Number.isFinite(start.getTime()) || start.toISOString().replace('.000Z','Z') !== input.startsAt.replace('.000Z','Z') ||
      start.getTime() <= now || start.getTime() - now > 366 * 86400000) throw new WorkflowError('invalid_mentor')
  if (typeof input.durationMinutes !== 'number' || !mentoringDurations.includes(input.durationMinutes as typeof mentoringDurations[number])) throw new WorkflowError('invalid_mentor')
  return { startsAt: start.toISOString(), durationMinutes: input.durationMinutes, agenda: mentorText(input.agenda,3,400) }
}
export function mentoringEvaluation(input: Record<string,unknown>) {
  if (typeof input.rating !== 'number' || !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) throw new WorkflowError('invalid_mentor')
  return {rating: input.rating, comment: mentorText(input.comment,0,280)}
}
export function mentoringOverlap(request: MentoringRequest, schedule: { startsAt: string; durationMinutes: number }, requests: MentoringRequest[]) {
  const start = Date.parse(schedule.startsAt), end = start + schedule.durationMinutes * 60000
  return requests.some(other => other.id !== request.id && other.status === 'confirmed' &&
    (other.mentorId === request.mentorId || other.starId === request.starId) && other.startsAt && other.durationMinutes &&
    Date.parse(other.startsAt) < end && Date.parse(other.startsAt) + other.durationMinutes * 60000 > start)
}
