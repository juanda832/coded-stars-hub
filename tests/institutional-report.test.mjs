import assert from 'node:assert/strict'
import test from 'node:test'
import { reportPeriod, summarizeJdp, institutionalCsv, pilotMeasures } from '../lib/institutional-report.ts'

test('period bounds are inclusive by date, reject invalid dates and overlong ranges',()=>{
  assert.equal(reportPeriod('2026-12-01','2026-12-31').end,'2027-01-01T00:00:00.000Z')
  assert.throws(()=>reportPeriod('2026-02-30','2026-12-31'))
  assert.throws(()=>reportPeriod('2025-01-01','2026-12-31'))
})

test('records lack of operational evidence separately from negative outcomes',()=>{
  const m=(id,status)=>({id,status,hostId:'host-1',startsAt:'2026-12-13T14:00:00Z'})
  const meeting=[m('a','completed'),m('b','completed'),m('c','cancelled'),m('d','scheduled')]
  const registrations=['a','b','c'].map((id,i)=>({meetingId:id,userId:'star-'+i,status:'confirmed',requestedAt:'2026-12-01T13:00:00Z',updatedAt:'2026-12-01T14:00:00Z'}))
  const report=[
    {meetingId:'a',role:'host',userId:'host-1',meetingHeld:'yes',issues:[],createdAt:'2026-12-14T14:00:00Z'},
    {meetingId:'a',role:'host',userId:'host-previous',meetingHeld:'no',issues:[],createdAt:'2026-12-14T20:00:00Z'},
    {meetingId:'a',role:'star',userId:'star-0',starJoined:'yes',wasInvited:'no',testimony:'no',issues:['no_turn']},
  ]
  const value=summarizeJdp(meeting,registrations,report,{a:2},reportPeriod('2026-12-01','2026-12-31'))
  assert.equal(value.held,1)
  assert.equal(value.missingHeld,1)
  assert.equal(value.closedAssigned,2)
  assert.equal(value.missingStarReports,1)
  assert.equal(value.reportedAttending,1)
  assert.equal(value.reportedTestimony,0)
  assert.equal(value.reportedNoTurn,1)
  assert.equal(value.repeatedConfirmations,1)
  assert.equal(value.medianConfirmationMinutes,60)
  assert.equal(value.incidents,1)
})

test('confirmation time without records is unavailable and CSV guards spreadsheet formulas',()=>{
  assert.equal(summarizeJdp([],[],[],{},reportPeriod('2026-12-01','2026-12-31')).medianConfirmationMinutes,null)
  assert.match(institutionalCsv(['metric'],[['=1+1']]),/"'=1\+1"/)
})

test('elapsed JDP with a report counts without forcing closed status',()=>{
 const m={id:'a',hostId:'host-1',status:'scheduled',startsAt:'2026-12-01T10:00:00Z',duration:30}
 const value=summarizeJdp([m],[],[{meetingId:'a',role:'host',userId:'host-1',meetingHeld:'yes',createdAt:'2026-12-01T12:00:00Z',issues:[]}],{},reportPeriod('2026-12-01','2026-12-31'),Date.parse('2026-12-01T12:00:00Z'))
 assert.equal(value.closed,0)
 assert.equal(value.elapsedNotClosed,1)
 assert.equal(value.reportable,1)
 assert.equal(value.held,1)
 assert.equal(value.upcoming,0)
})

test('pilot aggregates distinguish recorded applicant participation from testimony and do not infer analytics',()=>{
 const result=pilotMeasures({uniqueApplicants:4,confirmations:2,reportedTestimony:1},3,2,0)
 assert.deepEqual(result,{applicants:4,confirmations:2,testimonies:1,workshopAttendance:3,projectParticipants:2,reportedErrors:0})
 assert.equal('activeUsers' in result,false)
})

test('cancelled meetings keep application history without inflating coverage or timing',()=>{
 const m=(id,status)=>({id,status,startsAt:'2026-12-12T14:00:00Z'})
 const r={meetingId:'gone',userId:'s',status:'confirmed',requestedAt:'2026-12-01T13:00:00Z',updatedAt:'2026-12-01T14:00:00Z'}
 const period=reportPeriod('2026-12-01','2026-12-31')
 for(const meetings of [[m('gone','cancelled')],[m('gone','cancelled'),m('open','scheduled')]]){
   const j=summarizeJdp(meetings,[r],[],{},period)
   assert.equal(j.confirmations,0)
   assert.equal(j.planned-j.cancelled,meetings.length-1)
   assert.equal(j.medianConfirmationMinutes,null)
   assert.equal(j.timedConfirmations,0)
   assert.equal(j.applications,1)
 }
 const active=summarizeJdp([m('gone','cancelled'),m('live','live')],[r,{...r,meetingId:'live',updatedAt:'2026-12-01T13:12:00Z'}],[],{},period)
 assert.equal(active.confirmations,1)
 assert.equal(active.medianConfirmationMinutes,12)
})
