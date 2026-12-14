'use client'
import {workspaceFetch} from './workspace-fetch.ts'

import type { PushPreferences } from './push-policy'

let bindingEpoch = 0
export const pushBindingEpoch = () => bindingEpoch
export function invalidatePushBinding() { bindingEpoch++ }

type PushState = {active:boolean; binding?:string; preferences?:PushPreferences}

// Some service-worker and PushManager calls can hang on backgrounded or
// unsupported browsers. They must not hold the logout/profile switch forever.
export async function pushDeadline<T>(work:Promise<T>,ms=1500):Promise<T>{
  let timer:ReturnType<typeof setTimeout>|undefined
  try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('push_timeout')),ms)})])}
  finally{clearTimeout(timer)}
}

async function registration() {
  if (!('serviceWorker' in navigator)) return
  return pushDeadline(navigator.serviceWorker.getRegistration())
}

export async function pushApi(body: object): Promise<PushState> {
  const response = await workspaceFetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4000)})
  const result = await response.json()
  if (!response.ok) throw new Error(String(result.error || ''))
  return result
}

function workerMessage(worker:ServiceWorker|null,body:object):Promise<unknown>{
  if(!worker)return Promise.resolve(null)
  return new Promise(resolve => {
    const channel = new MessageChannel()
    function finish(value:unknown) { clearTimeout(timer); channel.port1.close(); resolve(value) }
    const timer = window.setTimeout(()=>finish(null),1200)
    channel.port1.onmessage = event => finish(event.data)
    try { worker.postMessage(body,[channel.port2]) } catch { finish(null) }
  })
}
export async function pushWorkerEpoch(worker:ServiceWorker|null){
  const value=await workerMessage(worker,{type:'HUB_PUSH_EPOCH'})
  if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw new Error('push_worker_update')
  return value
}
export async function bindPushWorker(worker: ServiceWorker | null, binding: string | null, epoch: number, workerEpoch?:number) {
  if (!worker || (binding && (epoch !== bindingEpoch||!Number.isSafeInteger(workerEpoch)))) return false
  return await workerMessage(worker,{type:'HUB_PUSH_BINDING',binding,epoch:workerEpoch})===true
}

export async function detachPushDevice(removeServer = true) {
  invalidatePushBinding()
  try {
    const current = await registration()
    if (!current) return {worker:false,server:false,browser:false}
    const local = await bindPushWorker(current.active,null,bindingEpoch)
    const subscription=await pushDeadline(current.pushManager?.getSubscription()??Promise.resolve(null))
    if (!subscription) return {worker:local,server:true,browser:true}
    const [server,browser]=await Promise.all([
      removeServer?pushApi({action:'disable',endpoint:subscription.endpoint}).then(()=>true,()=>false):Promise.resolve(false),
      pushDeadline(subscription.unsubscribe()).then(async removed=>removed||!(await pushDeadline(current.pushManager.getSubscription())),()=>false).catch(()=>false)
    ])
    return {worker:local,server,browser}
  } catch {return {worker:false,server:false,browser:false}}
}

export async function syncPushDevice(lang: 'es'|'en', reviewer: boolean, isCurrent = () => true) {
  const epoch = bindingEpoch
  const valid = () => epoch === bindingEpoch && isCurrent()
  const current = await registration()
  if (!current?.pushManager) return
  const subscription = await pushDeadline(current.pushManager.getSubscription())
  if (!valid()) return
  if(!subscription){await bindPushWorker(current.active,null,epoch);return}
  if (reviewer) { await detachPushDevice(false); return }
  if(typeof Notification!=='undefined'&&Notification.permission!=='granted'){await detachPushDevice();return}
  try {
    const workerEpoch=await pushWorkerEpoch(current.active)
    const device = await pushApi({action:'state',endpoint:subscription.endpoint,language:lang})
    if (!valid()) return
    if (device.active && device.binding) { await bindPushWorker(current.active,device.binding,epoch,workerEpoch); return }
    await detachPushDevice(false)
  } catch {
    // A temporary failure is not proof this device belongs to the signed-in account.
    if (valid()) await bindPushWorker(current.active,null,epoch)
  }
}
