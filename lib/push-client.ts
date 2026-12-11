'use client'

import type { PushPreferences } from './push-policy'

let bindingEpoch = 0
export const pushBindingEpoch = () => bindingEpoch
export function invalidatePushBinding() { bindingEpoch++ }

type PushState = {active:boolean; binding?:string; preferences?:PushPreferences}

async function registration() {
  if (!('serviceWorker' in navigator)) return
  return navigator.serviceWorker.getRegistration()
}

export async function pushApi(body: object): Promise<PushState> {
  const response = await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4000)})
  const result = await response.json()
  if (!response.ok) throw new Error(String(result.error || ''))
  return result
}

export function bindPushWorker(worker: ServiceWorker | null, binding: string | null, epoch: number) {
  if (!worker || (binding && epoch !== bindingEpoch)) return Promise.resolve(false)
  return new Promise<boolean>(resolve => {
    const channel = new MessageChannel()
    function finish(ok: boolean) { clearTimeout(timer); channel.port1.close(); resolve(ok) }
    const timer = window.setTimeout(()=>finish(false),1200)
    channel.port1.onmessage = event => finish(event.data === true)
    try { worker.postMessage({type:'HUB_PUSH_BINDING',binding},[channel.port2]) } catch { finish(false) }
  })
}

export async function detachPushDevice(removeServer = true) {
  invalidatePushBinding()
  try {
    const current = await registration()
    if (!current) return
    await bindPushWorker(current.active,null,bindingEpoch)
    const subscription = await current.pushManager?.getSubscription()
    if (!subscription) return
    if (removeServer) await pushApi({action:'disable',endpoint:subscription.endpoint}).catch(()=>{})
    await subscription.unsubscribe()
  } catch {}
}

export async function syncPushDevice(lang: 'es'|'en', reviewer: boolean, isCurrent = () => true) {
  const epoch = bindingEpoch
  const valid = () => epoch === bindingEpoch && isCurrent()
  const current = await registration()
  if (!current?.pushManager) return
  const subscription = await current.pushManager.getSubscription()
  if (!subscription || !valid()) return
  if (reviewer) { await detachPushDevice(false); return }
  try {
    const device = await pushApi({action:'state',endpoint:subscription.endpoint,language:lang})
    if (!valid()) return
    if (device.active && device.binding) { await bindPushWorker(current.active,device.binding,epoch); return }
    await detachPushDevice(false)
  } catch {
    // A temporary failure is not proof this device belongs to the signed-in account.
    if (valid()) await bindPushWorker(current.active,null,epoch)
  }
}
