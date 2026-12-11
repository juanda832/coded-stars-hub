import type { Meeting, MeetingReport, Registration, ReportReview } from './types.ts'
import { WorkflowError } from './workflow-error.ts'

export const portfolioCategories = [
  'program', 'experience', 'competition', 'project', 'skill', 'language',
  'learning', 'leadership', 'volunteering', 'community', 'achievement',
] as const
export type PortfolioCategory = typeof portfolioCategories[number]
export type PortfolioReviewState = 'private' | 'pending' | 'verified' | 'changes_requested'
export type PortfolioEntry = {
  id: string
  category: PortfolioCategory
  title: string
  description: string
  month: string
  state: PortfolioReviewState
  version: number
  updatedAt: string
}
export type SharedPortfolioEntry = Omit<PortfolioEntry, 'state'> & {
  reviewKey: string
  ownerName: string
  state: Exclude<PortfolioReviewState, 'private'>
}
export type PortfolioContribution = {
  id: string
  program: string
  month: string
  confirmed: boolean
  attendance: 'pending' | 'recorded' | 'unconfirmed' | 'disputed'
  testimony: 'pending' | 'recorded' | 'no_turn' | 'not_recorded' | 'disputed'
  validated: boolean
  cancelled: boolean
}

export function portfolioDraft(body: Record<string, unknown>) {
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const category = portfolioCategories.find(value => value === body.category)
  const month = typeof body.month === 'string' ? body.month : ''
  if (title.length < 3 || title.length > 100 || description.length > 900 || !category ||
    typeof body.month !== 'string' || (month && !/^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(month))) {
    throw new WorkflowError('invalid_entry')
  }
  return { title, description, category, month }
}

export function sortPortfolioEntries<T extends Pick<PortfolioEntry, 'month' | 'updatedAt'>>(items: T[]) {
  return items.sort((a, b) => (b.month || b.updatedAt.slice(0, 7)).localeCompare(a.month || a.updatedAt.slice(0, 7)) ||
    b.updatedAt.localeCompare(a.updatedAt))
}

function conflicting(first: string | undefined, second: string | undefined) {
  return (first === 'yes' && second === 'no') || (first === 'no' && second === 'yes')
}

export function portfolioContributions(
  userId: string, meetings: Meeting[], applications: Registration[],
  reports: MeetingReport[], reviews: ReportReview[],
): PortfolioContribution[] {
  const confirmed = new Set(applications.filter(item => item.userId === userId && item.status === 'confirmed').map(item => item.meetingId))
  const own = new Map(reports.filter(item => item.role === 'star' && item.userId === userId).map(item => [item.meetingId, item]))
  const hosts = new Map(reports.filter(item => item.role === 'host').map(item => [item.meetingId, item]))
  const reviewByMeeting = new Map(reviews.map(item => [item.meetingId, item]))
  return meetings.filter(meeting => confirmed.has(meeting.id) || own.has(meeting.id)).map(meeting => {
    const personal = own.get(meeting.id)
    const reportedHost = hosts.get(meeting.id)
    const host = confirmed.has(meeting.id) && reportedHost?.userId === meeting.hostId ? reportedHost : undefined
    const review = reviewByMeeting.get(meeting.id)
    const attendanceConflict = conflicting(personal?.starJoined, host?.starJoined) ||
      (personal?.starJoined === 'yes' && host?.meetingHeld === 'no')
    const testimonyConflict = conflicting(personal?.testimony, host?.testimony) ||
      (personal?.testimony === 'yes' && host?.meetingHeld === 'no')
    const attended = personal?.starJoined === 'yes' || host?.starJoined === 'yes'
    const spoke = personal?.testimony === 'yes' || host?.testimony === 'yes'
    const noTurn = (personal?.starJoined === 'yes' && personal.wasInvited === 'no') ||
      (host?.starJoined === 'yes' && host.wasInvited === 'no')
    const validation = !attendanceConflict && !testimonyConflict &&
      personal?.starJoined === 'yes' && host?.starJoined === 'yes' && host.meetingHeld === 'yes' &&
      !conflicting(personal.wasInvited, host.wasInvited) &&
      personal.testimony === host.testimony && ['yes', 'no'].includes(personal.testimony) &&
      Boolean(review?.reportIds?.includes(personal.id) && review?.reportIds?.includes(host.id))
    return {
      id: meeting.id, program: meeting.program, month: meeting.startsAt.slice(0, 7),
      confirmed: confirmed.has(meeting.id),
      attendance: attendanceConflict ? 'disputed' : attended ? 'recorded' :
        personal?.starJoined === 'no' || host?.starJoined === 'no' ? 'unconfirmed' : 'pending',
      testimony: testimonyConflict || attendanceConflict ? 'disputed' : spoke && attended ? 'recorded' : noTurn ? 'no_turn' :
        personal?.testimony === 'no' || host?.testimony === 'no' ? 'not_recorded' : 'pending',
      validated: validation,
      cancelled: meeting.status === 'cancelled',
    } satisfies PortfolioContribution
  }).sort((a, b) => b.month.localeCompare(a.month))
}
