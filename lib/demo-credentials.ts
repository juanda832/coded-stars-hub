import type { Meeting, MeetingReport, Registration } from './types.ts'

export type DemoEvidence = 'attendance' | 'testimony'
export type DemoCredentialState = 'requested' | 'issued' | 'revoked'
export type DemoCredential = {
  id: string
  group: string
  ownerId: string
  meetingId: string
  kind: DemoEvidence
  status: DemoCredentialState
  requestedAt: string
  issuedAt?: string
  revokedAt?: string
  verificationId?: string
  history: { state: DemoCredentialState; at: string; actorId: string }[]
}
export type PublicDemoCredential = { status: 'issued' | 'revoked'; kind: DemoEvidence; issuedAt: string; revokedAt?: string }

export const demoEvidence = (meeting: Meeting | undefined, records: Registration[], reports: MeetingReport[], userId: string): DemoEvidence | undefined => {
  if (meeting?.status !== 'completed' || !records.some(item => item.meetingId === meeting.id && item.userId === userId && item.status === 'confirmed')) return
  const report = reports.find(item => item.userId === userId && item.role === 'star' && item.meetingId === meeting.id)
  const hostDeniesMeeting = reports.some(item => item.meetingId === meeting.id && item.role === 'host' && item.meetingHeld === 'no')
  if (report?.starJoined !== 'yes' || hostDeniesMeeting) return
  return report.testimony === 'yes' ? 'testimony' : 'attendance'
}
export const validVerificationId = (value: string) => /^[a-f0-9]{48}$/.test(value)
