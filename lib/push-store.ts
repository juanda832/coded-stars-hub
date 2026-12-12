import 'server-only'
import { ECDH, createHash, randomUUID } from 'node:crypto'
import { currentDatabaseScope, execute, query, queryOne, withDatabase } from './database'
import { hasAssignedRole } from './account-roles'
import { directoryUsers } from './user-directory'
import { pushConfiguration } from './push-config'
import { duringPushQuietHours, parseBrowserPush, parsePushPreferences, pushEndpoint, type BrowserPushSubscription, type PushCategory, type PushPreferences, type PushWirePayload } from './push-policy'
import { WorkflowError } from './workflow-error'
import type { Meeting, MeetingReport, Registration, User } from './types'

const devices = 'push_devices'
const jobs = 'push_jobs'
const day = 24 * 3600000
const maxDevices = 5
const deviceLifetime = 60 * day
type PushDevice = {id: string; userId: string; role: User['role']; binding: string; subscription: BrowserPushSubscription; preferences: PushPreferences; refreshedAt: number}
type PushJob = {id: string; deviceId: string; binding: string; category: PushCategory; expiresAt: number; keepUntil: number; claimed: boolean}
export type PushDelivery = {deviceId: string; subscription: BrowserPushSubscription; payload: PushWirePayload}
type UserTarget = {id: string; role?: User['role']}
const digest = (value: string) => createHash('sha256').update(value).digest('hex')

async function rows<T>(collection: string): Promise<T[]> {
  return (await query('SELECT json FROM records WHERE collection=? ORDER BY rowid', collection)).map(row => JSON.parse(String(row.json)) as T)
}
async function row<T>(collection: string, id: string): Promise<T | undefined> {
  const result = await queryOne('SELECT json FROM records WHERE collection=? AND id=?', collection, id)
  return result && JSON.parse(String(result.json)) as T
}
async function write(collection: string, id: string, value: unknown) {
  await execute('INSERT INTO records(collection,id,json) VALUES(?,?,?) ON CONFLICT(collection,id) DO UPDATE SET json=excluded.json', collection, id, JSON.stringify(value))
}
async function remove(collection: string, id: string) {
  await execute('DELETE FROM records WHERE collection=? AND id=?', collection, id)
}

function isExpired(device: PushDevice, now: number) {
  return device.refreshedAt + deviceLifetime <= now || (device.subscription.expirationTime !== null && device.subscription.expirationTime <= now)
}
function isOwned(device: PushDevice | undefined, user: User): device is PushDevice {
  return device?.userId === user.id && device.role === user.role
}
function activeScope() {
  return !currentDatabaseScope()?.startsWith('coded_hub_review_')
}

export async function pushDeviceAction(user: User, body: Record<string, unknown>) {
  if (user.reviewer) throw new WorkflowError('Los avisos del dispositivo están deshabilitados en el recorrido.',403)
  const action = body.action
  const configuration = pushConfiguration()
  const now = Date.now()
  if (!configuration && action !== 'disable' && action !== 'state') throw new WorkflowError('Los avisos del dispositivo todavía no están habilitados.',503)

  if (action === 'enable') {
    const subscription = parseBrowserPush(body.subscription, now)
    const preferences = parsePushPreferences(body.preferences)
    if (!subscription || !preferences) throw new WorkflowError('Revisa la suscripción y tus preferencias.')
    const { p256dh } = subscription.keys
    try { ECDH.convertKey(p256dh,'prime256v1','base64url','base64url','uncompressed') } catch { throw new WorkflowError('La clave del dispositivo no es válida.') }
    const id = digest(subscription.endpoint)
    const previous = await row<PushDevice>(devices, id)
    if (previous && !isExpired(previous, now) && !isOwned(previous,user)) throw new WorkflowError('El dispositivo ya está asociado a otro perfil.',409)
    const keepBinding = isOwned(previous,user) && !isExpired(previous,now) && previous.subscription.keys.p256dh === p256dh && previous.subscription.keys.auth === subscription.keys.auth
    const existing = (await rows<PushDevice>(devices)).filter(device => device.userId === user.id && device.id !== id && !isExpired(device, now))
    if (existing.length >= maxDevices) throw new WorkflowError('Has alcanzado el límite de dispositivos. Desactiva uno para añadir otro.',409)
    const binding = keepBinding ? previous.binding : randomUUID()
    const device = {id,userId:user.id,role:user.role,binding,subscription,preferences,refreshedAt:now}
    await write(devices,id,device)
    return {active:true,binding,preferences}
  }

  const endpoint = pushEndpoint(body.endpoint)
  if (!endpoint) throw new WorkflowError('La suscripción del dispositivo no es válida.')
  const id = digest(endpoint)
  const device = await row<PushDevice>(devices,id)
  if (action === 'state') {
    if (!configuration || !isOwned(device,user) || isExpired(device,now)) return {active:false}
    const language = body.language === 'es' || body.language === 'en' ? body.language : device.preferences.language
    const preferences = {...device.preferences, language}
    if (device.refreshedAt < now-day || language !== device.preferences.language)
      await write(devices,id,{...device,preferences,refreshedAt:now})
    return {active:true,binding:device.binding,preferences}
  }
  if (action === 'disable') {
    // A failed/obsolete bind may clean up exactly the server association it
    // created, never a newer one registered while the request was in flight.
    if (device?.userId === user.id && (body.binding===undefined||body.binding===device.binding)) await remove(devices,id)
    return {active:false}
  }
  if (action === 'preferences') {
    const preferences = parsePushPreferences(body.preferences)
    if (!preferences) throw new WorkflowError('Revisa los horarios y las categorías.')
    if (!isOwned(device,user) || isExpired(device,now)) throw new WorkflowError('Activa primero los avisos en este dispositivo.',409)
    await write(devices,id,{...device,preferences,refreshedAt:now})
    return {active:true,binding:device.binding,preferences}
  }
  throw new WorkflowError('Acción no reconocida.')
}

async function enqueue(target: UserTarget, category: PushCategory, eventId: string, lifetime: number, now: number, enrolled: PushDevice[], eligible?: Set<string>) {
  let queued = 0
  for (const device of enrolled) {
    if (device.userId !== target.id || (target.role && device.role !== target.role) || !device.preferences.categories.includes(category) || isExpired(device,now)) continue
    const id = digest(eventId + ':' + device.binding)
    eligible?.add(id)
    const job: PushJob = {id,deviceId:device.id,binding:device.binding,category,expiresAt:now+lifetime,keepUntil:now+7*day,claimed:false}
    const result = await execute('INSERT INTO records(collection,id,json) VALUES(?,?,?) ON CONFLICT(collection,id) DO NOTHING', jobs, id, JSON.stringify(job))
    queued += result.changes
  }
  return queued
}

export async function queuePushEvent(target: UserTarget, category: PushCategory, eventId: string, now = Date.now()) {
  if (!pushConfiguration() || !activeScope()) return
  await enqueue(target,category,eventId,day,now,await rows<PushDevice>(devices))
}

export async function queueOpportunityPush(targetIds: string[], opportunityId: string) {
  if (!targetIds.length || process.env.CODED_PUSH_OPPORTUNITY_MATCHES !== 'true' || !pushConfiguration() || !activeScope()) return 0
  const now = Date.now(), enrolled = await rows<PushDevice>(devices)
  let count = 0
  for (const id of new Set(targetIds)) count += await enqueue({id,role:'star'},'opportunities','opportunity:'+opportunityId,day,now,enrolled)
  return count
}

async function queueReminders(now: number, enrolled: PushDevice[]) {
  const eligible = new Set<string>()
  const recipientDevices = enrolled.filter(device => device.preferences.categories.includes('reminders'))
  if (!recipientDevices.length) return eligible
  const [meetings, registrations, reports] = await Promise.all([
    rows<Meeting>('meetings'),
    query('SELECT meeting_id AS "meetingId",user_id AS "userId",status FROM applications WHERE status=?','confirmed') as unknown as Promise<Pick<Registration,'meetingId'|'userId'|'status'>[]>,
    rows<MeetingReport>('reports'),
  ])
  const confirmed = new Map(registrations.map(registration=>[registration.meetingId,registration]))
  const reported = new Set(reports.map(report=>report.meetingId+':'+report.role))
  const administrators = new Set(recipientDevices.filter(device=>device.role === 'admin').map(device=>device.userId))
  for (const meeting of meetings) {
    const start = Date.parse(meeting.startsAt)
    if (!Number.isFinite(start) || meeting.status === 'cancelled') continue
    const star = confirmed.get(meeting.id)
    if (meeting.status === 'scheduled' && start > now && start-now <= day) {
      if (star) await enqueue({id:star.userId,role:'star'},'reminders','starts:'+meeting.id+':'+meeting.startsAt,start-now,now,recipientDevices,eligible)
      else for (const id of administrators) await enqueue({id,role:'admin'},'reminders','uncovered:'+meeting.id+':'+meeting.startsAt,start-now,now,recipientDevices,eligible)
      continue
    }
    // Duration is optional for host submissions. An unknown end never implies a final result.
    const end = start + (meeting.duration ?? 0)*60000
    const ended = meeting.status === 'completed' || (typeof meeting.duration === 'number' && end < now && meeting.status !== 'live')
    if (!ended || start > now || now-end > 2*day) continue
    const missingHost = Boolean(meeting.hostId && !reported.has(meeting.id+':host'))
    const missingStar = Boolean(star && !reported.has(meeting.id+':star'))
    if (missingHost) await enqueue({id:meeting.hostId,role:'host'},'reminders','result:'+meeting.id,day,now,recipientDevices,eligible)
    if (missingHost || missingStar) for (const id of administrators) await enqueue({id,role:'admin'},'reminders','pending:'+meeting.id,day,now,recipientDevices,eligible)
  }
  return eligible
}

export async function claimPushDeliveries(includeReminders = false, now = Date.now()): Promise<PushDelivery[]> {
  return withDatabase(async()=>{
    const enrolled = await rows<PushDevice>(devices)
    const users = enrolled.length ? new Map((await directoryUsers()).map(user=>[user.id,user])) : new Map<string, User>()
    const active = new Map<string,PushDevice>()
    for (const device of enrolled) {
      const user = users.get(device.userId)
      if (isExpired(device,now) || !user || !hasAssignedRole(user,device.role)) await remove(devices,device.id)
      else active.set(device.id,device)
    }
    const eligibleReminders = includeReminders ? await queueReminders(now,[...active.values()]) : undefined
    const output: PushDelivery[] = []
    for (const job of await rows<PushJob>(jobs)) {
      const device = active.get(job.deviceId)
      if (!device || device.binding !== job.binding || job.keepUntil <= now) {
        await remove(jobs,job.id)
        continue
      }
      if (job.claimed || job.expiresAt <= now || output.length >= 20 ||
          (job.category === 'reminders' && !eligibleReminders?.has(job.id)) ||
          !device.preferences.categories.includes(job.category) || duringPushQuietHours(device.preferences,new Date(now))) continue
      await write(jobs,job.id,{...job,claimed:true})
      output.push({deviceId:device.id,subscription:device.subscription,payload:{binding:device.binding,language:device.preferences.language,tag:job.id.slice(0,32)}})
    }
    return output
  })
}

export async function expirePushDevice(id: string, binding: string) {
  await withDatabase(async()=>{
    const device = await row<PushDevice>(devices,id)
    if (device?.binding === binding) await remove(devices,id)
  })
}
