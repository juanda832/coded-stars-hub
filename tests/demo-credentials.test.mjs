import test from 'node:test'
import assert from 'node:assert/strict'
import { demoEvidence, validVerificationId } from '../lib/demo-credentials.ts'

const meeting = {id:'example',status:'completed'}
const registration = {meetingId:meeting.id,userId:'first-star',status:'confirmed'}
const report = {meetingId:meeting.id,userId:'first-star',role:'star',meetingHeld:'unknown',starJoined:'yes',testimony:'no'}

test('record evidence preserves attendance without a turn and recognizes completed testimony',()=>{
  assert.equal(demoEvidence(meeting,[registration],[report],'first-star'),'attendance')
  assert.equal(demoEvidence(meeting,[registration],[{...report,testimony:'yes'}],'first-star'),'testimony')
})
test('pending, unassigned, live, unknown and host-only evidence cannot create a demo record',()=>{
  assert.equal(demoEvidence(meeting,[{...registration,status:'pending'}],[report],'first-star'),undefined)
  assert.equal(demoEvidence(meeting,[registration],[report],'other-star'),undefined)
  assert.equal(demoEvidence({...meeting,status:'live'},[registration],[report],'first-star'),undefined)
  assert.equal(demoEvidence(meeting,[registration],[{...report,starJoined:'unknown'}],'first-star'),undefined)
  assert.equal(demoEvidence(meeting,[registration],[{...report,role:'host'}],'first-star'),undefined)
  assert.equal(demoEvidence(meeting,[registration],[report,{...report,role:'host',meetingHeld:'no'}],'first-star'),undefined)
})
test('opaque verification ids are constrained before storage access',()=>{
  assert.equal(validVerificationId('123abc'.repeat(8)),true)
  for (const id of ['../example','cert-'+('123abc'.repeat(7)),'0'.repeat(47)]) assert.equal(validVerificationId(id),false)
})
