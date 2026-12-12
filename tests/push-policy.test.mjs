import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createECDH, randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { duringPushQuietHours, parseBrowserPush, parsePushPreferences, pushCategoryForNotice, pushEndpoint, pushRoleForNotice, relevantJdp } from '../lib/push-policy.ts'

const chrome = 'https://fcm.googleapis.com/fcm/send/test-notify-provider-only'
const firefox = 'https://updates.push.services.mozilla.com/wpush/v2/example-subscription-key'
const apple = 'https://web.push.apple.com/example-subscription-key'
const edge = 'https://wns2-am3p.notify.windows.com/notify/long-provider-token-sample'
const settings = {categories:['meetings','reminders'],language:'es',zone:'America/La_Paz',quietStart:'22:00',quietEnd:'07:00'}

test('only known HTTPS Web Push provider URL structures are accepted',()=>{
  for (const url of [chrome,firefox,apple,edge,'https://fcm.googleapis.com/wp/example-device-token:alt-token']) assert.equal(pushEndpoint(url),url)
  for (const url of [null, 'http://'+new URL(chrome).host+new URL(chrome).pathname, 'https://127.0.0.1/path',
    'https://fcm.googleapis.com.example.invalid/fcm/send/test-notify-provider-only','https://example.invalid@fcm.googleapis.com/fcm/send/test-notify-provider-only',
    chrome+'?external=1',chrome+'#token',chrome.replace('/fcm/','/other/'),chrome.replace('/send/','/send/../send/'),chrome.replace('googleapis.com','googleapis.com:8443')]) assert.equal(pushEndpoint(url),null)
})

test('Browser Web Push requires a real key pair shape and rejects expired subscriptions and malformed preferences',()=>{
  const p256dh=createECDH('prime256v1').generateKeys('base64url')
  const auth=randomBytes(16).toString('base64url')
  const subscription = {endpoint:chrome,keys:{p256dh,auth},expirationTime:null}
  assert.deepEqual(parseBrowserPush(subscription),subscription)
  assert.equal(parseBrowserPush({...subscription,expirationTime:Date.now()-1}),null)
  assert.equal(parseBrowserPush({...subscription,keys:{p256dh,auth:'invalid'}}),null)
  assert.deepEqual(parsePushPreferences(settings),settings)
  for (const changes of [{language:'de'},{zone:'Nowhere/Missing'},{quietStart:''},{quietEnd:'22:00'},{categories:['meetings','meetings']},{categories:['unknown']}]) {
    assert.equal(parsePushPreferences({...settings,...changes}),null)
  }
})

test('quiet hours handle midnight and a DST offset without server timezone dependence',()=>{
  assert.equal(duringPushQuietHours(settings,new Date('2030-01-02T05:00:00Z')),true)
  assert.equal(duringPushQuietHours(settings,new Date('2030-01-02T11:00:00Z')),false)
  const daytime = {...settings,zone:'America/New_York',quietStart:'08:00',quietEnd:'10:00'}
  assert.equal(duringPushQuietHours(daytime,new Date('2030-07-02T12:30:00Z')),true)
  assert.equal(duringPushQuietHours(daytime,new Date('2030-01-02T12:30:00Z')),false)
})

test('notices preserve role and JDP matching needs the chosen program and any declared language',()=>{
  assert.equal(pushCategoryForNotice('Ya respondieron tu pregunta'),'messages')
  assert.equal(pushRoleForNotice('Ya respondieron tu pregunta'),'star')
  assert.equal(pushRoleForNotice('Nueva solicitud por revisar'),'admin')
  assert.equal(pushRoleForNotice('Coordinación publicó tu JDP'),'host')
  assert.equal(pushCategoryForNotice('Unknown template'),undefined)
  const profile={programs:['Orlando'],languages:['Español']}
  assert.equal(relevantJdp(profile,{program:'Orlando',language:''}),true)
  assert.equal(relevantJdp(profile,{program:'Orlando',language:'English'}),false)
  assert.equal(relevantJdp(profile,{program:'',language:'Español'}),false)
})

test('service worker discards revoked bindings and renders static copy only',async()=>{
  const dispatchers = new Map()
  const notifications = []
  const registration={showNotification:async(title,options)=>notifications.push([title,options])}
  const self={addEventListener:(type,fn)=>dispatchers.set(type,fn),registration}
  const sandbox=vm.createContext({self})
  vm.runInContext(await readFile(new URL('../public/hub-worker.js',import.meta.url),'utf8'),sandbox)
  vm.runInContext("pushBinding = async () => 'binding-of-the-current-device'",sandbox)
  let complete
  const event = {data:{json:()=>({binding:'binding-of-someone-else',tag:'a'.repeat(32),language:'en'})},waitUntil:promise=>{complete=promise}}
  dispatchers.get('push')(event)
  await complete
  assert.equal(notifications.length,0)
  event.data.json=()=>({binding:'binding-of-the-current-device',tag:'b'.repeat(32),language:'en',
    title:'PRIVATE-X',body:'PRIVATE-X',url:'https://private.example/zoom'})
  dispatchers.get('push')(event)
  await complete
  assert.equal(notifications.length,1)
  assert.doesNotMatch(JSON.stringify(notifications),/PRIVATE-X|private\.example|binding-of-the-current/)
  assert.match(JSON.stringify(notifications),/Open the Hub/)
})

test('a push being displayed cannot survive concurrent device revocation',async()=>{
  const dispatchers=new Map(),closed=[]
  let binding='old-binding'
  const self={addEventListener:(type,fn)=>dispatchers.set(type,fn),registration:{
    showNotification:async()=>{binding=undefined},
    getNotifications:async({tag})=>[{tag,close:()=>closed.push(tag)}],
  }}
  const sandbox=vm.createContext({self,fixture:()=>binding})
  vm.runInContext(await readFile(new URL('../public/hub-worker.js',import.meta.url),'utf8'),sandbox)
  vm.runInContext('pushBinding = async () => fixture()',sandbox)
  let complete
  dispatchers.get('push')({data:{json:()=>({binding:'old-binding',tag:'c'.repeat(32),language:'es'})},waitUntil:p=>{complete=p}})
  await complete
  assert.deepEqual(closed,['hub-'+'c'.repeat(32)])
})
