import 'server-only'
import { randomUUID } from 'node:crypto'
import type { Meeting, MeetingHandoff, User } from './types'
import { meetingDraft } from './meeting-draft'
import { changeMeeting, notify, notifyAdmins, records, saveRecord } from './store'
import { WorkflowError } from './workflow-error'

const collection = 'meeting_handoffs'

export async function meetingHandoffsFor(user: User) {
  if (user.role === 'star') return []
  return (await records<MeetingHandoff>(collection)).filter(item => user.role === 'admin' || item.hostId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function sendMeetingHandoff(user: User, body: Record<string, unknown>) {
  if (user.role !== 'host') throw new WorkflowError('Solo el anfitrión puede enviar su JDP a coordinación.',403)
  if (typeof body.schoolName !== 'string' || !body.schoolName.trim() ||
      typeof body.date !== 'string' || typeof body.time !== 'string')
    throw new WorkflowError('Completa el colegio, la fecha y la hora de Orlando.')
  let draft: ReturnType<typeof meetingDraft>
  try {
    draft = meetingDraft({ schoolName:body.schoolName, date:body.date, time:body.time, program:body.program, joinUrl:body.joinUrl })
  } catch (error) {
    throw new WorkflowError(error instanceof Error ? error.message : 'Revisa los datos de la JDP.')
  }
  if (!draft.joinUrl) throw new WorkflowError('Agrega el enlace de acceso a la JDP.')
  const schoolName = draft.schoolName!
  const matches = await meetingHandoffsFor(user)
  if (matches.some(item => item.startsAt === draft.startsAt && item.schoolName.toLowerCase() === schoolName.toLowerCase())) {
    throw new WorkflowError('Esta JDP ya se envió a coordinación. Puedes consultar su estado aquí.',409)
  }
  const id = randomUUID()
  const item: MeetingHandoff = { id, schoolName, program:draft.program, startsAt:draft.startsAt, joinUrl:draft.joinUrl,
    hostId:user.id, hostName:user.name, createdAt:new Date().toISOString() }
  await saveRecord(collection, id, item)
  await notifyAdmins('handoff:'+id, 'Nueva JDP enviada por un anfitrión', `${user.name} compartió la JDP de ${schoolName}. Revísala en Reuniones.`)
  return item
}

export async function publishMeetingHandoff(user: User, id: unknown) {
  if (user.role !== 'admin') throw new WorkflowError('Coordinación publica las JDP enviadas.',403)
  const item = (await meetingHandoffsFor(user)).find(record => record.id === id)
  if (!item) throw new WorkflowError('No encontramos esta JDP enviada.',404)
  if (item.meetingId) return item
  const existing = (await records<Meeting>('meetings')).find(meeting => meeting.hostId === item.hostId &&
    meeting.startsAt === item.startsAt && meeting.schoolName?.trim().toLowerCase() === item.schoolName.toLowerCase())
  if (existing && (existing.status !== 'scheduled' || existing.joinUrl !== item.joinUrl))
    throw new WorkflowError('Ya existe una JDP con este colegio y horario. Revisa su enlace y estado en la agenda.',409)
  const meeting = existing ?? await changeMeeting(user, {schoolName:item.schoolName, program:item.program, startsAt:item.startsAt,
    joinUrl:item.joinUrl, hostId:item.hostId })
  const published = {...item, meetingId:meeting.id}
  await saveRecord(collection, item.id, published)
  await notify(item.hostId, meeting.id, 'Coordinación publicó tu JDP', `Ya puedes abrir la reunión de ${item.schoolName} en tu agenda.`)
  return published
}
