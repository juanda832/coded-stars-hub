import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shareMessage, shareTemplates, whatsappHref } from '../lib/share-hub.ts'

test('Manual WhatsApp links always use the approved public Hub and no selected phone number',()=>{
  for(const language of ['es','en']) for(const kind of shareTemplates){
    const message=shareMessage(kind,language),target=new URL(whatsappHref(message))
    assert.equal(target.origin,'https://wa.me')
    assert.equal(target.pathname,'/')
    assert.equal(target.searchParams.get('text'),message)
    assert.ok(message.includes('https://coded-stars-beta.vercel.app/'))
    assert.doesNotMatch(message,/zoom\.us|@|participantId/)
  }
})
