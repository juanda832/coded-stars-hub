import test from 'node:test'
import assert from 'node:assert/strict'
import {readRoute,routeHash,isHubHashRoute} from '../lib/navigation.ts'

test('Academy deep links restore only recognized views for authorized profiles',()=>{
 for(const view of ['Talleres','Proyectos','Recursos','Generaciones','Encuestas','Mentorías']){
  const hash=routeHash('Academia',view)
  assert.equal(isHubHashRoute(hash),true)
  for(const role of ['admin','star']) assert.deepEqual(readRoute(hash,role),{section:'Academia',view})
  assert.deepEqual(readRoute(hash,'host'),{section:'Academia',view:['Recursos','Encuestas'].includes(view)?view:''})
 }
 assert.deepEqual(readRoute('#/academia?vista=unknown','star'),{section:'Academia',view:''})
 assert.equal(routeHash('Academia','https://example.com'),'#/academia')
})
