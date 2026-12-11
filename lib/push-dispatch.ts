import 'server-only'
import { sendNotification } from 'web-push'
import { pushConfiguration } from './push-config'
import { pushEndpoint } from './push-policy'
import { claimPushDeliveries, expirePushDevice, type PushDelivery } from './push-store'

export async function dispatchPush(includeReminders = false, send = sendNotification) {
  const configuration = pushConfiguration()
  if (!configuration) return 0
  const deliveries = await claimPushDeliveries(includeReminders)
  let sent = 0
  for (let index = 0; index < deliveries.length; index += 5) {
    await Promise.all(deliveries.slice(index,index+5).map(async ({deviceId,subscription,payload}:PushDelivery) => {
      if (!pushEndpoint(subscription.endpoint)) return
      try {
        await send(subscription,JSON.stringify(payload),{vapidDetails:configuration,TTL:1800,urgency:'normal',timeout:3500,topic:payload.tag})
        sent++
      } catch (error) {
        const status = (error as {statusCode?:number} | null)?.statusCode
        if (status === 410 || status === 404) await expirePushDevice(deviceId,payload.binding)
      }
    }))
  }
  return sent
}
