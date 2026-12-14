import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {globSync} from 'node:fs'
import {assertExpectedView,viewKey} from '../lib/workspace-view.ts'
import {createHubClient} from '../lib/hub-client.ts'
import {reviewTourSteps} from '../lib/review-tour.ts'

const staff={id:'coordinator-a',role:'admin'}
const review={...staff,reviewer:{id:staff.id}}
test('Browser writes cannot silently change account, role or reviewer',()=>{
  assert.doesNotThrow(()=>assertExpectedView(viewKey(staff),staff,true))
  assert.doesNotThrow(()=>assertExpectedView(null,staff,false))
  for(const [old,current] of [[null,staff],[staff,review],[review,staff],[staff,{...staff,role:'star'}],[review,{...review,reviewer:{id:'another'}}],[staff,{...staff,id:'coordinator-b'}]]){
    assert.throws(()=>assertExpectedView(old&&viewKey(old),current,true),e=>e.status===409)
  }
})
test('A mismatched snapshot removes stale content and freezes further refreshes until reopening',async()=>{
  let calls=0
  const client=createHubClient({fetcher:async()=>++calls===1?Response.json({user:staff,meetings:[],notifications:[]}):new Response(null,{status:409})})
  await client.refresh()
  assert.equal(client.getSnapshot().phase,'ready')
  await client.refresh()
  client.offline()
  await client.refresh()
  assert.equal(calls,2)
  assert.equal(client.getSnapshot().phase,'changed')
  assert.equal(client.getSnapshot().data,null)
})
test('A tour URL cannot silently open the wrong workspace',async()=>{
 const client=createHubClient({fetcher:async()=>Response.json({user:staff,meetings:[],notifications:[]}),acceptView:user=>!!user.reviewer})
 await client.refresh()
 assert.equal(client.getSnapshot().phase,'changed')
 assert.equal(client.getSnapshot().data,null)
})
test('Every authenticated POST selects mutation checks, including modules and role controls',()=>{
 const posts=globSync('app/api/**/route.ts').filter(f=>f!=='app/api/auth/route.ts'&&f!=='app/api/push/dispatch/route.ts')
 let checked=0
 for(const f of posts){
  const body=readFileSync(f,'utf8').split('export async function POST(')[1]
  if(!body)continue
  assert.match(body,/currentUser\(\{[^}]*mutation:\s*true/,f)
  checked++
 }
 assert.ok(checked>=17)
})
test('Guided paths include resources, sample recognition, announcements and opportunity management',()=>{
 const star=reviewTourSteps('star'),staff=reviewTourSteps('institutional')
 assert.ok(star.some(s=>s.view==='Recursos'))
 assert.ok(star.some(s=>s.section==='Constancias de demostración'))
 assert.ok(staff.some(s=>s.section==='Publicaciones'))
 assert.ok(staff.some(s=>s.section==='Oportunidades'))
})
