import test from 'node:test'
import assert from 'node:assert/strict'
import { effectiveOpportunityStatus, matchingOpportunityStars, normalizeOpportunity, opportunityIsExpired, opportunityLink, orderedOpportunities, publicOpportunity } from '../lib/opportunities.ts'

const source = 'https://education.example.com/activities/demo'
const cutoff = new Date('2034-07-13T02:00:00.000Z')
const fields = {title:'Proyecto ficticio', description:'Una descripción de prueba para el catálogo.',
  organizer:'Organizador ficticio', category:'steam', origin:'external', format:'online', language:'es',
  cost:'paid', amount:'12,50', currency:'EUR', deadline:'2034-07-12', deadlineZone:'America/New_York',
  eventDate:'2034-07-16', officialLink:source, sourceLink:source, confirmed:true, verification:'Se revisó el catálogo ficticio.',
}
const make = (change = {}) => normalizeOpportunity({...fields,...change},true,cutoff)
const record = (change = {}) => ({...make().fields, id:'fixture', status:'published', version:1,
  createdAt:'2034-07-01T00:00:00.000Z', updatedAt:'2034-07-01T00:00:00.000Z',
  review:{approvedBy:'coordination-private',approvedAt:'2034-07-01T00:00:00.000Z'},editor:{verification: fields.verification},...change,
})

test('opportunity links require a public HTTPS hostname and discard credentials as invalid', () => {
  for (const invalid of ['javascript:alert(1)', 'https://a:b@example.com/', 'http://example.com/', 'https://127.0.0.1/', 'https://[::1]/',
    'https://workspace.local/', 'https://localhost/', 'https://example.com:444/', 'https://a.example.com/sp ace','https://codededucation.com\\evil.example.com/']) {
    assert.throws(()=>opportunityLink(invalid), {message:'invalidLink'})
  }
  assert.equal(opportunityLink(source), source)
})

test('publication requires editorial confirmation and a CODED-owned domain for an official source', () => {
  assert.throws(()=>make({confirmed:false}),{message:'verificationNeeded'})
  assert.throws(()=>make({origin:'proposal'}),{message:'verificationNeeded'})
  assert.throws(()=>make({verification:''}),{message:'verificationNeeded'})
  assert.throws(()=>make({officialLink:''}),{message:'invalidSource'})
  assert.throws(()=>make({origin:'official',sourceLink:'https://fakecodededucation.com/'}),{message:'invalidSource'})
  assert.equal(make({origin:'official',sourceLink:'https://www.codingeducation.us/'}).fields.origin,'official')
  assert.equal(normalizeOpportunity({...fields,origin:'proposal',confirmed:false,description:'',sourceLink:''},false,cutoff).fields.origin,'proposal')
})

test('cost and dates distinguish unconfirmed information, free events, and a verified fee', () => {
  assert.equal(make().fields.amount,12.5)
  assert.equal(make({cost:'free'}).fields.amount,null)
  assert.equal(make({cost:'unknown'}).fields.currency,'')
  assert.throws(()=>make({cost:'paid',amount:''}),{message:'invalidCost'})
  assert.throws(()=>make({currency:'ABC'}),{message:'invalidCost'})
  assert.throws(()=>make({deadline:'2034-02-30'}),{message:'invalidDate'})
  assert.throws(()=>make({deadlineZone:'Mars/Olympus'}),{message:'invalidDate'})
  assert.throws(()=>make({deadline:'2034-07-10'}),{message:'expiredDeadline'})
  assert.equal(opportunityIsExpired(make().fields,cutoff),false)
  assert.equal(opportunityIsExpired(make().fields,new Date('2034-07-13T05:00:00.000Z')),true)
  assert.equal(opportunityIsExpired(make({deadlineZone:''}).fields,new Date('2034-07-13T05:00:00.000Z')),false)
})

test('public readers see only approved opportunities, no editorial notes or closed registration links', () => {
  const open = publicOpportunity(record(),cutoff)
  assert.equal(open.status,'published')
  assert.equal(open.officialLink,source)
  assert.equal(Object.hasOwn(open,'review'),false)
  assert.equal(Object.hasOwn(open,'editor'),false)
  assert.equal(publicOpportunity(record({origin:'proposal'}),cutoff),undefined)
  assert.equal(publicOpportunity(record({status:'archived'}),cutoff),undefined)
  assert.equal(publicOpportunity(record({status:'draft'}),cutoff),undefined)
  assert.equal(publicOpportunity(record({review:undefined}),cutoff),undefined)
  const closed = publicOpportunity(record(),new Date('2034-07-13T05:00:00.000Z'))
  assert.equal(closed.status,'closed')
  assert.equal(closed.officialLink,'')
  assert.equal(closed.sourceLink,source)
  assert.equal(effectiveOpportunityStatus(record({status:'draft'}),new Date('2034-07-20T00:00:00.000Z')),'draft')
  assert.equal(orderedOpportunities([record(),record({id:'featured',featured:true,deadline:''})])[0].id,'featured')
})

test('notification relevance requires a declared program and a known matching language when specified', () => {
  const stars=[
    {userId:'one',programs:['London'],languages:['Español']},
    {userId:'two',programs:['London'],languages:['English']},
    {userId:'three',programs:['Tokyo'],languages:['Español']},
  ]
  assert.deepEqual(matchingOpportunityStars({relatedProgram:'London',language:'es'},stars),['one'])
  assert.deepEqual(matchingOpportunityStars({relatedProgram:'London',language:'unspecified'},stars),['one','two'])
  assert.deepEqual(matchingOpportunityStars({relatedProgram:'London',language:'multiple'},stars),[])
  assert.deepEqual(matchingOpportunityStars({relatedProgram:'',language:'es'},stars),[])
})
