import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {point,stops,milestones,projectPhotos} from '../lib/star-atlas.ts'
import {projectCategories} from '../lib/projects.ts'
test('the atlas only maps program cities and shows public CODED sources',()=>{
 assert.deepEqual(Object.keys(stops),['Orlando','London','Tokyo'])
 for(const [id,v] of Object.entries(stops)){
  assert.deepEqual(Object.keys(v).sort(),['city','focus','latitude','longitude','photo','prompt','source'])
  for(const offset of Object.values(point(id)))assert(parseFloat(offset)>0&&parseFloat(offset)<100)
  for(const pair of [v.focus,v.city,v.prompt])assert(pair.length===2&&pair.every(Boolean))
 }
 for(const record of [...milestones,...Object.values(stops)])assert.equal(new URL(record.source).origin,'https://codingeducation.us')
 assert.equal(parseFloat(point('Orlando').left)<parseFloat(point('London').left),true)
})
test('all categories and destinations use local images',()=>{
 assert.deepEqual(Object.keys(projectPhotos).sort(),[...projectCategories].sort())
 for(const id of [...Object.values(projectPhotos),...Object.values(stops).map(v=>v.photo)])assert(existsSync('public/photos/visual/'+id+'.webp'))
})
