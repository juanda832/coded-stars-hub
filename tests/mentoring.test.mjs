import test from 'node:test'
import assert from 'node:assert/strict'
import { mentorText, mentorDraft, mentoringSchedule, mentoringEvaluation, mentoringOverlap } from '../lib/mentoring.ts'
test('mentor registration validates category, modality and contact-free text',()=>{
 assert.deepEqual(mentorDraft({area:'ai',modality:'online',availability:'Tardes'}),{area:'ai',modality:'online',availability:'Tardes'})
 assert.throws(()=>mentorDraft({area:'other',modality:'online',availability:'Tardes'}),/invalid_mentor/)
 for(const value of ['a@x.com','https://ejemplo.test','www.ejemplo.test','mydomain.com','@handle','+1 (123) 456-7890'])assert.throws(()=>mentorText(value,1,160),/mentor_private_text/)
})
test('agenda is UTC canonical, future, bounded and supervised text',()=>{
 const now=Date.parse('2026-12-01T00:00:00Z')
 const schedule={startsAt:'2026-12-02T13:00:00Z',durationMinutes:30,agenda:'Ejercicio ficticio'}
 assert.equal(mentoringSchedule(schedule,now).startsAt,'2026-12-02T13:00:00.000Z')
 assert.throws(()=>mentoringSchedule({...schedule,startsAt:'2026-12-02T13:00:00'},now),/invalid_mentor/)
 assert.throws(()=>mentoringSchedule({...schedule,durationMinutes:17},now),/invalid_mentor/)
 assert.throws(()=>mentoringSchedule({...schedule,startsAt:'2026-11-11T00:00:00Z'},now),/invalid_mentor/)
 assert.throws(()=>mentoringEvaluation({rating:6,comment:''}),/invalid_mentor/)
 assert.deepEqual(mentoringEvaluation({rating:4,comment:' Buen ejercicio '}),{rating:4,comment:'Buen ejercicio'})
})
test('manual schedule conflicts consider Star and mentor and ignore adjacent or withdrawn sessions',()=>{
 const desired={id:'r1',starId:'s1',mentorId:'m1'}
 const schedule={startsAt:'2026-12-02T14:00:00Z',durationMinutes:30}
 const conflict={id:'r2',starId:'s2',mentorId:'m1',status:'confirmed',startsAt:'2026-12-02T13:45:00Z',durationMinutes:30}
 assert.equal(mentoringOverlap(desired,schedule,[conflict]),true)
 assert.equal(mentoringOverlap(desired,schedule,[{...conflict,mentorId:'m2',starId:'s1'}]),true)
 assert.equal(mentoringOverlap(desired,schedule,[{...conflict,startsAt:'2026-12-02T13:30:00Z'}]),false)
 assert.equal(mentoringOverlap(desired,schedule,[{...conflict,status:'withdrawn'}]),false)
 assert.equal(mentoringOverlap(desired,schedule,[{...conflict,id:'r1'}]),false)
})
