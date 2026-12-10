import test from 'node:test'
import assert from 'node:assert/strict'
import {previousTestimony} from '../lib/testimony-draft.ts'

test('Preserves original testimony wording in the new free draft', () => {
  const old = JSON.stringify({Orlando:{moment:'Met an engineer.',learning:'Hice una pregunta.',takeaway:'Volvería.'}})
  assert.equal(previousTestimony(old,'Orlando'),'Met an engineer.\n\nHice una pregunta.\n\nVolvería.')
  assert.equal(previousTestimony(old,'Tokyo'),'')
  assert.equal(previousTestimony('{','Orlando'),'')
})
