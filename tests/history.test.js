import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, reducer, STEPS } from '../src/state/flow.js'

const store = new Map()
globalThis.localStorage = { getItem:key => store.get(key) ?? null, setItem:(key, value) => store.set(key, String(value)), removeItem:key => store.delete(key) }
const { loadHistory, saveHistory, gmailThreadUrl } = await import('../src/services/history.js')

const sent = (companyId, status = 'En attente') => ({ companyId, companyName:`Entreprise ${companyId}`, recipientEmail:`${companyId}@exemple.fr`, gmailMessageId:`m-${companyId}`, gmailThreadId:`t-${companyId}`, status, sentAt:`2026-12-1${companyId}T10:00:00.000Z` })

test('applications are kept per Google account and updated in place', () => {
  saveHistory('Lea@Gmail.com', [sent(1), sent(2)])
  saveHistory('lea@gmail.com', [sent(1, 'Accepté')])
  saveHistory('autre@gmail.com', [sent(3)])
  const rows = loadHistory('LEA@gmail.com')
  assert.equal(rows.length, 2)
  assert.equal(rows.find(row => row.companyId === 1).status, 'Accepté')
  assert.equal(loadHistory('autre@gmail.com').length, 1)
  assert.deepEqual(loadHistory('inconnu@gmail.com'), [])
})
test('a returning account opens straight on the dashboard', () => {
  const account = { email:'lea@gmail.com' }
  const state = reducer({ ...initial, view:'history' }, { type:'openHistory', account, applications:[sent(1)] })
  assert.equal(state.view, 'flow')
  assert.equal(STEPS[state.step], 'dashboard')
  assert.equal(state.historyMode, true)
  assert.equal(reducer(state, { type:'home' }).view, 'landing')
})
test('each application links to its Gmail conversation', () => {
  assert.equal(gmailThreadUrl('lea@gmail.com', sent(1)), 'https://mail.google.com/mail/?authuser=lea%40gmail.com#all/t-1')
})
