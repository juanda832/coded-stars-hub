import 'server-only'
import { randomBytes, randomUUID } from 'node:crypto'
import { queryOne, withDatabase } from './database'
import { requirePersonalAccess } from './auth-mode'
import { withHubStore } from './review-session'
import { records, saveRecord, snapshot } from './store'
import { assertAccountAccess } from './user-directory'
import { exampleWorkspace, teamWorkspaceEnabled } from './workspace-mode'
import { WorkflowError } from './workflow-error'
import { demoEvidence, validVerificationId, type DemoCredential, type PublicDemoCredential } from './demo-credentials'
import type { User } from './types'

const requests = 'demo_credentials_v1'
const receipts = 'demo_verification_v1'

function demoGroup(actor: User) {
  if (process.env.CODED_ALLOW_REAL_ACCOUNTS === 'true' || teamWorkspaceEnabled() || actor.role === 'host') {
    throw new WorkflowError('Las constancias están disponibles en el recorrido ficticio.', 403)
  }
  if (actor.reviewer) return 'review:' + actor.reviewer.id
  if (process.env.VERCEL !== '1' && !requirePersonalAccess() && exampleWorkspace(undefined)) return 'local-demo'
  throw new WorkflowError('Las constancias están disponibles en el recorrido ficticio.', 403)
}

export async function demoCredentials(actor: User) {
  const group = demoGroup(actor)
  const list = await withDatabase(async () => {
    await assertAccountAccess(actor)
    return (await records<DemoCredential>(requests))
      .filter(row => row.group === group && (actor.role === 'admin' || row.ownerId === actor.id))
      .map(({ group, history, ownerId, ...row }) => ({ ...row, history: history.map(({ state, at }) => ({ state, at })) }))
  })
  if (actor.role === 'admin') return { list, eligible: [] }
  const eligible = await withHubStore(actor, async () => {
    const { meetings, registrations, reports } = await snapshot()
    return meetings.flatMap(meeting => {
      const kind = demoEvidence(meeting, registrations, reports, actor.id)
      return kind && !list.some(row => row.meetingId === meeting.id) ? [{ id: meeting.id, title: meeting.title, kind }] : []
    })
  })
  return { list, eligible }
}

export async function changeDemoCredential(actor: User, body: Record<string, unknown>) {
  const group = demoGroup(actor)
  if (body.action === 'request' && actor.role === 'star') {
    if (typeof body.meetingId !== 'string') throw new WorkflowError('Elige una JDP con asistencia registrada.')
    const meetingId = body.meetingId
    const kind = await withHubStore(actor, async () => {
      await assertAccountAccess(actor)
      const data = await snapshot()
      return demoEvidence(data.meetings.find(item => item.id === meetingId), data.registrations, data.reports, actor.id)
    })
    if (!kind) throw new WorkflowError('Elige una JDP con asistencia registrada.')
    return withDatabase(async () => {
      await assertAccountAccess(actor)
      const previous = (await records<DemoCredential>(requests)).find(row => row.group === group && row.ownerId === actor.id && row.meetingId === meetingId)
      if (previous) throw new WorkflowError('Ya existe una solicitud para esta reunión.', 409)
      const id = randomUUID(), at = new Date().toISOString()
      await saveRecord(requests, id, { id, group, ownerId: actor.id, meetingId, kind, status: 'requested', requestedAt: at,
        history: [{ state: 'requested', at, actorId: actor.id }] } satisfies DemoCredential)
    })
  }
  if (actor.role !== 'admin' || (body.action !== 'issue' && body.action !== 'revoke')) throw new WorkflowError('Sin permiso.', 403)
  return withDatabase(async () => {
    await assertAccountAccess(actor)
    const previous = (await records<DemoCredential>(requests)).find(row => row.group === group && row.id === body.id)
    if (!previous) throw new WorkflowError('No encontramos esta solicitud.', 404)
    const issuing = body.action === 'issue'
    if ((issuing && previous.status !== 'requested') || (!issuing && previous.status !== 'issued')) {
      throw new WorkflowError('El estado de la constancia cambió. Actualiza la lista.', 409)
    }
    const now = new Date().toISOString()
    const verificationId = previous.verificationId ?? randomBytes(24).toString('hex')
    const issuedAt = previous.issuedAt ?? now
    const status = issuing ? 'issued' : 'revoked'
    const receipt: PublicDemoCredential = { status, kind: previous.kind, issuedAt, ...(issuing ? {} : { revokedAt: now }) }
    const next: DemoCredential = { ...previous, ...receipt, verificationId,
      history: [...previous.history, { state: status, at: now, actorId: actor.id }] }
    await saveRecord(requests, previous.id, next)
    await saveRecord(receipts, verificationId, receipt)
  })
}

export async function readPublicDemoCredential(code: string): Promise<PublicDemoCredential | undefined> {
  if (!validVerificationId(code) || process.env.CODED_ALLOW_REAL_ACCOUNTS === 'true' || teamWorkspaceEnabled()) return
  return withDatabase(async () => {
    const row = await queryOne('SELECT json FROM records WHERE collection=? AND id=?', receipts, code)
    return row && JSON.parse(String(row.json))
  },undefined,{readOnly:true})
}
