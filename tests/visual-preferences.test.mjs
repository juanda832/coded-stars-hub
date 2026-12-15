import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {visualChoice,resourceScene} from '../lib/visual-preferences.ts'
import {film,topics} from '../lib/film-guide.ts'

const photos = JSON.parse(readFileSync('lib/visual-photos.json','utf8'))
const exists = id => assert.ok(photos.some(p=>p.id===id),id)

test('Home separates profile, current meeting and discovery',()=>{
  assert.deepEqual(visualChoice([],undefined,[],[]),{program:undefined,scene:'alma',reason:'discover'})
  assert.deepEqual(visualChoice(['unlisted'],'Tokyo',[],[]),{program:'Tokyo',scene:'skytree',reason:'meeting'})
  assert.deepEqual(visualChoice(['London','Tokyo'],'Orlando',[],[]),{program:'London',scene:'thames',reason:'profile'})
})

test('An active commitment takes precedence over declared interests without changing destination',()=>{
  const items=[{relation:'pending',category:'communication'},{relation:'confirmed',category:'programming'}]
  const args=[['Orlando'],'Tokyo',['technology','leadership']]
  assert.deepEqual(visualChoice(...args,items),{program:'Orlando',scene:'pi',reason:'activity'})
  assert.deepEqual(visualChoice(...args,items.slice(0,1)),{program:'Orlando',scene:'compute',reason:'interest'})
  for (const interest of ['technology','steam','leadership','entrepreneurship','international','communication']) exists(visualChoice([],undefined,[interest],[]).scene)
})

test('Curated images map to existing resources and video posters, never arbitrary URLs',()=>{
  for(const category of ['programming','ai','robotics','math','engineering','research','entrepreneurship','finance','leadership','communication','competitions','testimonies','tutorials'])exists(resourceScene('id',category))
  const guide=readFileSync('lib/film-guide.ts','utf8')
  const ids=[...guide.matchAll(/"([\w-]{11})": \{/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,14)
  for(const id of ids){
    const {scene,topic}=film({video:{source:{provider:'youtube',id}}})
    exists(scene)
    assert.ok(topics[topic])
    assert.equal(film({video:{source:{provider:'vimeo',id}}}),undefined)
  }
})
