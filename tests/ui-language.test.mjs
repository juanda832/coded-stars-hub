import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {assistantIntentText} from '../lib/assistant-language.ts'
import {createUiCopy, readUiLanguage} from '../lib/ui-language.ts'

const english = JSON.parse(readFileSync(new URL('../lib/ui-en.json', import.meta.url), 'utf8'))

test('Only English and Spanish are accepted as locale preferences', () => {
  assert.equal(readUiLanguage('en'), 'en')
  for (const value of ['es', 'pt', '<script>', '', undefined]) assert.equal(readUiLanguage(value), 'es')
})

test('English versions keep every template placeholder and preserve names verbatim', () => {
  const markers = value => (value.match(/\{\d+\}/g) ?? []).sort()
  for (const [source, target] of Object.entries(english)) assert.deepEqual(markers(target), markers(source), source)
  const name = 'Colegio Niño Jesús — {0} & Amigos'
  assert.equal(createUiCopy(english).phrase('{0} y coordinación pueden ayudarte antes de la JDP.', [name]),
    name + ' and coordination can help before the meeting.')
})

test('English phrases resolve to the same agenda, application and outcome intents', () => {
  assert.equal(assistantIntentText('show me meetings this week in english', 'en'), 'buscar reunion reuniones esta semana en english')
  assert.equal(assistantIntentText('cancel my application', 'en'), 'retirar mi solicitud')
  assert.equal(assistantIntentText('i did not get to speak', 'en'), 'i no tuve la palabra')
  assert.equal(assistantIntentText('the second one', 'en'), 'la segunda')
  assert.equal(assistantIntentText('hola', 'es'), 'hola')
})
