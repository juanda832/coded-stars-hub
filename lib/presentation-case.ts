import 'server-only'
import { dayKey } from './meeting-utils'
import { withHubStore } from './review-session'
import { changeMeeting, changeMeetingStatus, records, requestParticipation, saveRecord, snapshot, submitReport } from './store'
import { ORLANDO_ZONE } from './time-zones'
import type { User } from './types'
import { assertAccountAccess, directoryUsers } from './user-directory'
import { WorkflowError } from './workflow-error'

const collection = 'presentation_case'
const candidates = ['star-2', 'star-3']

function presentationReviewer(user: User): User {
  if (user.role !== 'admin' || user.reviewer || process.env.CODED_ALLOW_REAL_ACCOUNTS === 'true')
    throw new WorkflowError('La presentación solo está disponible en el espacio de prueba.', 403)

  return { ...user, reviewer: { id: user.id, name: user.name } }
}

export async function preparePresentationCase(user: User) {
  const reviewer = presentationReviewer(user)
  return withHubStore(reviewer, async () => {
    await assertAccountAccess(reviewer)
    const [previous] = await records<{ meetingId: string }>(collection)
    let earliest = Date.now() + 72 * 60 * 60 * 1000
    if (previous) {
      const { meetings, registrations } = await snapshot()
      const meeting = meetings.find(item => item.id === previous.meetingId)
      const requests = registrations.filter(item => item.meetingId === previous.meetingId)
      if (meeting?.status === 'scheduled' && meeting.hostId === 'host-1' && Date.parse(meeting.startsAt) > Date.now() + 60 * 60 * 1000 &&
          requests.length === candidates.length &&
          candidates.every(id => requests.some(item => item.userId === id && item.status === 'pending'))) return meeting.id
      if (meeting && meeting.status === 'scheduled') earliest = Math.max(earliest, Date.parse(meeting.startsAt) + 25 * 60 * 60 * 1000)
    }

    const date = dayKey(new Date(earliest), ORLANDO_ZONE)
    const meeting = await changeMeeting(reviewer, {
      schoolName: 'Colegio Horizonte · Demostración',
      program: 'Orlando',
      language: 'Español',
      date,
      time: '17:00',
      duration: 45,
      hostId: 'host-1',
      hostNote: 'Contaremos con cinco minutos para el testimonio. Abre la ficha de la JDP para revisar los detalles.',
      joinUrl: 'https://example.com/jdp',
    })
    for (const candidate of candidates) await requestParticipation(meeting.id, candidate)
    await saveRecord(collection, 'current', { meetingId: meeting.id })
    return meeting.id
  })
}

export async function finishPresentationCase(user: User, id: string) {
  const reviewer = presentationReviewer(user)
  return withHubStore(reviewer, async () => {
    await assertAccountAccess(reviewer)
    const [caseRecord] = await records<{ meetingId: string }>(collection)
    if (caseRecord?.meetingId !== id) throw new WorkflowError('Abre el caso de demostración vigente.', 404)
    const { meetings, registrations, reports } = await snapshot()
    const meeting = meetings.find(item => item.id === id)
    const assignment = registrations.find(item => item.meetingId === id && item.status === 'confirmed')
    if (!meeting || meeting.status === 'cancelled' || !assignment)
      throw new WorkflowError('Confirma a un Star para mostrar el cierre de este caso.', 409)
    const users = await directoryUsers()
    const host = users.find(item => item.id === meeting.hostId && item.role === 'host')
    const star = users.find(item => item.id === assignment.userId && item.role === 'star')
    if (!host || !star) throw new WorkflowError('El caso necesita un anfitrión y un Star de prueba.', 409)
    if (meeting.status !== 'completed') await changeMeetingStatus(id, reviewer, 'completed')
    const outcome = { scenario: 'no_turn', families: 'yes', issues: ['no_turn'] }
    if (!reports.some(item => item.meetingId === id && item.userId === host.id))
      await submitReport(id, host, { ...outcome, meetingHeld: 'yes' })
    if (!reports.some(item => item.meetingId === id && item.userId === star.id))
      await submitReport(id, star, outcome)
    return id
  })
}
