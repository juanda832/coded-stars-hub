export const pushCategories = ['meetings', 'messages', 'opportunities', 'followUp', 'reminders'] as const
export type PushCategory = typeof pushCategories[number]
export type PushPreferences = {
  categories: PushCategory[]
  language: 'es' | 'en'
  zone: string
  quietStart: string
  quietEnd: string
}
export type BrowserPushSubscription = {endpoint: string; keys: {p256dh: string; auth: string}; expirationTime: number | null}
export type PushWirePayload = {binding: string; language: PushPreferences['language']; tag: string}

const hours = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const base64url = /^[A-Za-z0-9_-]+$/

export function pushEndpoint(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2300) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || url.href !== value) return null
    const cleanToken = /^\/[A-Za-z0-9._~:=+%/-]{16,2200}$/.test(url.pathname) && !/%(?:0d|0a|2f|5c)/i.test(url.pathname)
    if (!cleanToken || url.pathname.includes('//')) return null
    if (url.hostname === 'fcm.googleapis.com' && /^\/(?:fcm\/send|wp)\//.test(url.pathname) && !url.search) return url.href
    if (url.hostname === 'updates.push.services.mozilla.com' && /^\/(?:wpush\/v[12]|push\/v1)\//.test(url.pathname) && !url.search) return url.href
    if (url.hostname === 'web.push.apple.com' && /^\/[A-Za-z0-9_=-]{16,2200}$/.test(url.pathname) && !url.search) return url.href
    if (/^wns[0-9]+(?:-[a-z0-9]+)?\.notify\.windows\.com$/.test(url.hostname) &&
        /^\/(?:[A-Za-z0-9_-]+\/)?(?:notify|wpn|throttled)\//.test(url.pathname) &&
        (!url.search || /^\?token=[A-Za-z0-9_~.%=-]{12,1800}$/.test(url.search))) return url.href
  } catch {}
  return null
}

export function validPushKey(value: unknown, bytes: number, uncompressed = false): value is string {
  if (typeof value !== 'string' || value.length !== Math.ceil(bytes * 4 / 3) || !base64url.test(value)) return false
  if (uncompressed && !/^B/.test(value)) return false
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  const extraBits = (6 - bytes * 8 % 6) % 6
  return extraBits === 0 || (alphabet.indexOf(value.at(-1)!) & ((1 << extraBits) - 1)) === 0
}

export function parseBrowserPush(value: unknown, now = Date.now()): BrowserPushSubscription | null {
  if (!value || typeof value !== 'object') return null
  const {endpoint: rawEndpoint, keys, expirationTime} = value as Partial<BrowserPushSubscription>
  const endpoint = pushEndpoint(rawEndpoint)
  if (!endpoint || !validPushKey(keys?.p256dh, 65, true) || !validPushKey(keys?.auth, 16)) return null
  if (expirationTime != null && (!Number.isSafeInteger(expirationTime) || expirationTime <= now)) return null
  return {endpoint, keys:{p256dh:keys.p256dh, auth:keys.auth}, expirationTime:expirationTime ?? null}
}

export function parsePushPreferences(value: unknown): PushPreferences | null {
  if (!value || typeof value !== 'object') return null
  const {categories, language, zone, quietStart, quietEnd} = value as Partial<PushPreferences>
  if (!Array.isArray(categories) || categories.length > pushCategories.length ||
      !categories.every(category => pushCategories.includes(category)) || new Set(categories).size !== categories.length) return null
  if ((language !== 'es' && language !== 'en') || typeof zone !== 'string' || zone.length > 80) return null
  if (typeof quietStart !== 'string' || typeof quietEnd !== 'string' || (!!quietStart !== !!quietEnd) ||
      (quietStart && (!hours.test(quietStart) || !hours.test(quietEnd) || quietStart === quietEnd))) return null
  try { new Intl.DateTimeFormat('en', {timeZone:zone}) } catch { return null }
  return {categories, language, zone, quietStart, quietEnd}
}

export function duringPushQuietHours(preferences: PushPreferences, now: Date): boolean {
  const {quietStart, quietEnd, zone} = preferences
  if (!quietStart) return false
  const clock = new Intl.DateTimeFormat('en-GB', {timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)
  return quietStart < quietEnd ? clock >= quietStart && clock < quietEnd : clock >= quietStart || clock < quietEnd
}

const meetingTitles = new Set([
  '¡Tu participación está confirmada!', 'Tu solicitud tiene una actualización', 'Star asignado a tu reunión',
  'Participación cancelada', 'Tu solicitud vuelve a revisión', 'Hace falta reasignar un Star', 'Cambios en una reunión',
  'Reunión actualizada', 'Cambio de anfitrión', 'Tienes una nueva JDP', 'Reunión cancelada', 'Reunión programada',
  'Nuevas indicaciones de tu JDP', 'Nueva JDP enviada por un anfitrión', 'Coordinación publicó tu JDP', 'Nueva solicitud por revisar'
])
const messageTitles = new Set(['Un Star tiene una pregunta', 'Nueva pregunta para el anfitrión', 'Ya respondieron tu pregunta'])
const followUpTitles = new Set(['Resultados por contrastar', 'Un encuentro necesita seguimiento', 'Nuevo resultado de una JDP'])

export function pushCategoryForNotice(title: string): PushCategory | undefined {
  if (meetingTitles.has(title)) return 'meetings'
  if (messageTitles.has(title)) return 'messages'
  if (followUpTitles.has(title)) return 'followUp'
}

export function pushRoleForNotice(title: string): 'star' | 'host' | 'admin' | undefined {
  if (followUpTitles.has(title) || ['Nueva pregunta para el anfitrión','Hace falta reasignar un Star','Nueva JDP enviada por un anfitrión','Nueva solicitud por revisar'].includes(title)) return 'admin'
  if (['Un Star tiene una pregunta','Star asignado a tu reunión','Reunión actualizada','Cambio de anfitrión','Tienes una nueva JDP','Coordinación publicó tu JDP'].includes(title)) return 'host'
  if (['Ya respondieron tu pregunta','¡Tu participación está confirmada!','Tu solicitud tiene una actualización','Tu solicitud vuelve a revisión','Cambios en una reunión','Nuevas indicaciones de tu JDP'].includes(title)) return 'star'
}

export function relevantJdp(profile: {programs: string[]; languages: string[]}, meeting: {program: string; language: string}): boolean {
  return Boolean(meeting.program && profile.programs.includes(meeting.program) && (!meeting.language || profile.languages.includes(meeting.language)))
}
