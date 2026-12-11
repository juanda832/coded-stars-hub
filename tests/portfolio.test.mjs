import test from 'node:test'
import assert from 'node:assert/strict'
import { portfolioContributions, portfolioDraft, sortPortfolioEntries } from '../lib/portfolio.ts'

const meeting = { id: 'demo', program: 'Orlando', startsAt: '2026-12-08T15:00:00Z', status: 'completed', hostId: 'host-1', joinUrl: 'https://private.test/link' }
const assigned = { userId: 'star-1', meetingId: meeting.id, status: 'confirmed' }
const star = { id: 'star-report', role: 'star', userId: 'star-1', meetingId: meeting.id, starJoined: 'yes', wasInvited: 'no', testimony: 'no', comment: 'Private result' }
const host = { ...star, id: 'host-report', role: 'host', userId: meeting.hostId, meetingHeld: 'yes', comment: 'Private host result' }
const reviewed = { meetingId: meeting.id, reportIds: [star.id, host.id], note: 'Private review note' }
const result = (applications, reports = [], reviews = [], meetings = [meeting]) => portfolioContributions('star-1', meetings, applications, reports, reviews)

test('portfolio declarations validate text and dates without inventing structured facts', () => {
  assert.deepEqual(portfolioDraft({ title: ' A robotics project ', description: ' Draft ', category: 'project', month: '2026-12' }),
    { title: 'A robotics project', description: 'Draft', category: 'project', month: '2026-12' })
  for (const invalid of [{ title: 'hi' }, { category: ['project'] }, { month: '2026-13' }, { month: {} }, { month: '2026-12-01' }]) {
    assert.throws(() => portfolioDraft({ title: 'Test entry', category: 'project', month: '', ...invalid }), /invalid_entry/)
  }
})

test('pending applications do not enter recognition or personal JDP contribution history', () => {
  assert.deepEqual(result([{ ...assigned, status: 'pending' }], [host], [reviewed]), [])
  assert.deepEqual(result([{ ...assigned, userId: 'other' }], [host], [reviewed]), [])
})

test('confirmed meetings remain separate from actual attendance and testimony', () => {
  const [entry] = result([assigned])
  assert.equal(entry.confirmed, true)
  assert.equal(entry.attendance, 'pending')
  assert.equal(entry.testimony, 'pending')
  assert.equal(entry.validated, false)
})

test('a missed turn preserves attendance and can still be reviewed by coordination', () => {
  const [entry] = result([assigned], [star, host], [reviewed])
  assert.equal(entry.attendance, 'recorded')
  assert.equal(entry.testimony, 'no_turn')
  assert.equal(entry.validated, true)
  assert.deepEqual(Object.keys(entry).sort(), ['attendance','cancelled','confirmed','id','month','program','testimony','validated'])
  assert.doesNotMatch(JSON.stringify(entry), /private|star-1|host-1|http/i)
})

test('a testimonio needs evidence and a disagreement is not counted as a verified contribution', () => {
  const withSpeech = { ...star, testimony: 'yes', wasInvited: 'yes' }
  const hostWithSpeech = { ...host, testimony: 'yes', wasInvited: 'yes' }
  assert.equal(result([assigned], [withSpeech, hostWithSpeech], [reviewed])[0].validated, true)
  assert.equal(result([assigned], [withSpeech, hostWithSpeech], [{ ...reviewed, reportIds: [star.id] }])[0].validated, false)
  assert.equal(result([assigned], [withSpeech, host], [reviewed])[0].testimony, 'disputed')
  assert.equal(result([assigned], [withSpeech, host], [reviewed])[0].validated, false)
  assert.equal(result([assigned], [star, { ...host, wasInvited: 'yes' }], [reviewed])[0].validated, false)
})

test('withdrawn prior participation only preserves what the Star originally reported', () => {
  const [entry] = result([{ ...assigned, status: 'withdrawn' }], [star, { ...host, testimony: 'yes' }], [reviewed], [{ ...meeting, status: 'cancelled' }])
  assert.equal(entry.confirmed, false)
  assert.equal(entry.cancelled, true)
  assert.equal(entry.testimony, 'no_turn')
  assert.equal(entry.attendance, 'recorded')
  assert.equal(entry.validated, false)
})

test('entries are ordered by the stated month and then update time', () => {
  const items = [{ id: 'old', month: '2026-01', updatedAt: '2026-12-11' },
    { id: 'new', month: '2026-12', updatedAt: '2026-12-09' },
    { id: 'undated', month: '', updatedAt: '2026-12-11' }]
  assert.deepEqual(sortPortfolioEntries(items).map(item => item.id), ['undated', 'new', 'old'])
})
