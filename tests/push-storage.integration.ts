// Isolated SQLite fixture. The Web Push transport is intercepted before any outgoing request.
import assert from 'node:assert/strict'
import { createECDH, randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { generateVAPIDKeys, generateRequestDetails, type sendNotification } from 'web-push'
import { authorizedPushDispatch, pushConfiguration } from '../lib/push-config'
import { withDatabase, execute } from '../lib/database'
import { dispatchPush } from '../lib/push-dispatch'
import { claimPushDeliveries, pushDeviceAction, queueOpportunityPush, queuePushEvent } from '../lib/push-store'
import { notify } from '../lib/store'
import type { PushPreferences } from '../lib/push-policy'
import type { User } from '../lib/types'

async function main() {
  const env = process.env
  assert.ok(!env.VERCEL && !env.DATABASE_URL, 'Use isolated local storage only')
  const dir = await mkdtemp(join(tmpdir(),'coded-push-isolated-'))
  env.CODED_DEMO_DB = join(dir,'test.sqlite')
  env.CODED_SEED_EXAMPLES = 'true'
  const keys = generateVAPIDKeys()
  Object.assign(env,{
    CODED_WEB_PUSH_ENABLED:'true',CODED_WEB_PUSH_CONTACT:'mailto:fixture@example.test',
    CODED_WEB_PUSH_PUBLIC_KEY:keys.publicKey,CODED_WEB_PUSH_PRIVATE_KEY:keys.privateKey,
    CODED_WEB_PUSH_CRON_SECRET:'local-test-only-secret-with-32-bytes'
  })
  const star:User = {id:'star-1',name:'Fixture',email:'star@example.test',role:'star',initials:'FX'}
  const host:User = {...star,id:'host-1',role:'host'}
  const admin:User = {...star,id:'admin-isa',role:'admin'}
  const preferences:PushPreferences = {categories:['meetings','messages','opportunities'],language:'es',zone:'America/La_Paz',quietStart:'',quietEnd:''}
  const subscription = (suffix:string) => ({
    endpoint:'https://fcm.googleapis.com/fcm/send/local-push-fixture-'+suffix,
    expirationTime:null,
    keys:{p256dh:createECDH('prime256v1').generateKeys('base64url'),auth:randomBytes(16).toString('base64url')},
  })
  const target = (user:User)=>({id:user.id,role:user.role})
  const starDevice = subscription('star'), hostDevice = subscription('host'), adminDevice = subscription('admin'), reviewerDevice=subscription('reviewer')
  const enable = (user:User, device:ReturnType<typeof subscription>, preferencesInput = preferences) => withDatabase(()=>pushDeviceAction(user,
    {action:'enable',subscription:device,preferences:preferencesInput}))
  const state = (user:User, device:ReturnType<typeof subscription>) => withDatabase(()=>pushDeviceAction(user,{action:'state',endpoint:device.endpoint}))
  const delivered: {endpoint:string; payload:Record<string,string>}[] = []
  const transport:typeof sendNotification = async (device, raw, options) => {
    if (typeof raw !== 'string') throw new Error('Missing fixture payload')
    const request = generateRequestDetails(device,raw,options!)
    const ciphertext = request.body
    assert.ok(ciphertext)
    assert.ok(!Buffer.from(ciphertext).includes(Buffer.from(raw)))
    assert.match(String(request.headers.Authorization),/^vapid t=/)
    assert.equal(request.headers['Content-Encoding'],'aes128gcm')
    assert.equal(request.headers.Topic,JSON.parse(raw).tag)
    delivered.push({endpoint:device.endpoint,payload:JSON.parse(raw)})
    return {statusCode:201,headers:{},body:''}
  }

  try {
    assert.ok(pushConfiguration())
    assert.equal(authorizedPushDispatch('Bearer '+env.CODED_WEB_PUSH_CRON_SECRET),true)
    assert.equal(authorizedPushDispatch('Bearer garbage'),false)
    const joined = await enable(star,starDevice)
    assert.equal(joined.active,true)
    assert.equal((await enable(star,starDevice)).binding,joined.binding)
    assert.deepEqual(await state(host,starDevice),{active:false})
    await assert.rejects(enable(host,starDevice),{status:409})
    await assert.rejects(enable({...admin,reviewer:{id:admin.id,name:'Fixture'}},reviewerDevice),{status:403})
    await enable(host,hostDevice)
    await enable(admin,adminDevice)
    await withDatabase(async()=>{
      await notify(star.id,'private-meeting-token','Ya respondieron tu pregunta','Fixture name and private Zoom link')
      await queuePushEvent(target(star),'meetings','same-event')
      await queuePushEvent(target(star),'meetings','same-event')
      await queuePushEvent(target(host),'followUp','disabled-category')
      await queuePushEvent({id:star.id,role:'host'},'meetings','role-mismatch')
    })
    const counts = await Promise.all([dispatchPush(false,transport),dispatchPush(false,transport)])
    assert.equal(counts[0]+counts[1],2)
    assert.equal(delivered.length,2)
    assert.equal(new Set(delivered.map(item=>item.payload.tag)).size,2)
    assert.ok(delivered.every(item=>item.endpoint===starDevice.endpoint))
    for (const item of delivered) {
      assert.deepEqual(Object.keys(item.payload).sort(),['binding','language','tag'])
      assert.doesNotMatch(JSON.stringify(item.payload),/private|Zoom|Fixture/i)
    }
    assert.equal(await dispatchPush(false,transport),0)

    await withDatabase(async()=>{
      assert.equal(await queueOpportunityPush([star.id,host.id],'public-1'),0)
      env.CODED_PUSH_OPPORTUNITY_MATCHES='true'
      assert.equal(await queueOpportunityPush([star.id,star.id,host.id],'public-1'),1)
      assert.equal(await queueOpportunityPush([star.id],'public-1'),0)
    })
    assert.equal(await dispatchPush(false,transport),1)

    const quietNow = new Date()
    quietNow.setUTCHours(5,0,0,0) // 01:00 in La Paz.
    const time = quietNow.getTime()
    const quiet = {...preferences,quietStart:'22:00',quietEnd:'07:00'}
    await withDatabase(async()=>{
      await pushDeviceAction(star,{action:'preferences',endpoint:starDevice.endpoint,preferences:quiet})
      await queuePushEvent(target(star),'meetings','during-quiet',time)
    })
    assert.equal((await claimPushDeliveries(false,time)).length,0)
    assert.equal((await claimPushDeliveries(false,time+7*3600000)).length,1)

    await withDatabase(async()=>{
      await pushDeviceAction(star,{action:'preferences',endpoint:starDevice.endpoint,preferences:{...preferences,categories:['reminders']}})
      await pushDeviceAction(admin,{action:'preferences',endpoint:adminDevice.endpoint,preferences:{...preferences,categories:['reminders']}})
      const start = new Date(Date.now()+12*3600000).toISOString()
      for (const id of ['fixture-upcoming','missing-star']) {
        await execute('INSERT INTO records(collection,id,json) VALUES(?,?,?)','meetings',id,JSON.stringify({id,startsAt:start,duration:45,status:'scheduled',hostId:host.id}))
      }
      await execute('INSERT INTO applications(id,meeting_id,user_id,status,requested_at,updated_at) VALUES(?,?,?,?,?,?)',
        'fixture-confirmation','fixture-upcoming',star.id,'confirmed',start,start)
    })
    const reminderBatch = await claimPushDeliveries(true)
    assert.deepEqual(reminderBatch.map(item=>item.subscription.endpoint).sort(),[starDevice.endpoint,adminDevice.endpoint].sort())
    assert.equal((await claimPushDeliveries(true)).length,0)

    await withDatabase(async()=>{
      await pushDeviceAction(star,{action:'disable',endpoint:starDevice.endpoint})
      await queuePushEvent(target(host),'messages','expired-provider')
    })
    assert.deepEqual(await state(star,starDevice),{active:false})
    assert.equal(await dispatchPush(false,async()=>{throw {statusCode:410}}),0)
    assert.deepEqual(await state(host,hostDevice),{active:false})

    env.CODED_WEB_PUSH_ENABLED='false'
    assert.equal(pushConfiguration(),null)
    assert.equal(await dispatchPush(true,()=>{throw new Error('Transport must not run')}),0)
    console.log('Web Push storage, role/device isolation, real VAPID encryption without outgoing delivery, concurrency, dedupe, quiet hours, reminders and revocation passed.')
  } finally {
    await rm(dir,{recursive:true,force:true})
  }
}
void main().catch(error=>{console.error(error);process.exitCode=1})
