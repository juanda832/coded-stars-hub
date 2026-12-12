import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGeneration,validateMembership,generationView } from '../lib/generations.ts'
const fields={title:'Fictional cohort',edition:'Test edition',program:'Test program'}
const group={...validateGeneration(fields),id:'fixture',status:'active',version:1,createdAt:'2034-10-01T12:00:00Z',updatedAt:'2034-10-01T12:00:00Z'}
const membership={status:'active',source:'declared',programs:['Fixture program'],responsibility:'Fixture role',verification:''}
const member=(id,change={})=>({id,generationId:'fixture',starId:id,joinedAt:group.createdAt,updatedAt:group.updatedAt,version:1,history:[{at:group.createdAt,status:'active',source:membership.source,programs:membership.programs,responsibility:membership.responsibility}],...validateMembership({...membership,...change})})
test('generation data stays explicitly declared unless staff records a verified source',()=>{
 assert.throws(()=>validateGeneration({...fields,title:''}),{message:'invalid'})
 const declared=validateMembership({...membership,verification:'A source not confirmed'})
 assert.equal(declared.source,'declared');assert.equal(declared.verification,'')
 assert.throws(()=>validateMembership({...membership,source:'verified'}),{message:'verificationNeeded'})
 assert.throws(()=>validateMembership({...membership,source:'verified',verified:true,verification:'short'}),{message:'verificationNeeded'})
 const verified=validateMembership({...membership,source:'verified',verified:true,verification:'Fixture round-trip source'})
 assert.equal(verified.source,'verified');assert.equal(verified.verification,'Fixture round-trip source')
 assert.deepEqual(validateMembership({...membership,programs:['One','One','Two']}).programs,['One','Two'])
 assert.throws(()=>validateMembership({...membership,programs:[1]}),{message:'invalid'})
})
test('generations are private and a Star only sees their own membership, history and never private verification evidence',()=>{
 const records=[member('one',{source:'verified',verified:true,verification:'Confidential source fixture'}),member('two')]
 const own=generationView(group,records,{id:'one',role:'star'})
 assert.equal(own.own.source,'verified');assert.equal(own.own.starId,'one');assert(!('verification' in own.own));assert(!('members' in own));assert(!JSON.stringify(own).includes('two'))
 assert.equal(generationView(group,records,{id:'outsider',role:'star'}),undefined)
 assert.equal(generationView(group,records,{id:'one',role:'host'}),undefined)
 assert.equal(generationView({...group,status:'archived'},records,{id:'one',role:'star'}).own.starId,'one')
 assert.equal(generationView(group,records,{id:'admin',role:'admin'}).members[0].verification,'Confidential source fixture')
})
