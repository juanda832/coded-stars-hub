import 'server-only'
import { createECDH, timingSafeEqual } from 'node:crypto'
import { validPushKey } from './push-policy'

export function pushConfiguration(env = process.env) {
  if (env.CODED_WEB_PUSH_ENABLED !== 'true') return null
  const {CODED_WEB_PUSH_CONTACT:subject, CODED_WEB_PUSH_PUBLIC_KEY:publicKey, CODED_WEB_PUSH_PRIVATE_KEY:privateKey} = env
  if (typeof subject !== 'string' || !/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(subject) ||
      !validPushKey(publicKey, 65, true) || !validPushKey(privateKey, 32)) return null
  try {
    const ecdh = createECDH('prime256v1')
    ecdh.setPrivateKey(Buffer.from(privateKey, 'base64url'))
    if (ecdh.getPublicKey('base64url') !== publicKey) return null
  } catch { return null }
  return {subject, publicKey, privateKey}
}

export function authorizedPushDispatch(authorization: string | null, env = process.env) {
  const secret = env.CODED_WEB_PUSH_CRON_SECRET || env.CRON_SECRET
  if (!secret || secret.length < 32 || !authorization) return false
  const expected = Buffer.from('Bearer ' + secret)
  const actual = Buffer.from(authorization)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
