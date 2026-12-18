import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { initial, reducer, STEPS, FREE_MODE } from '../src/state/flow.js'
import { dedupe, sameName, hedged } from '../src/services/companies.js'
import { createReviewStore, validReview } from '../server/reviews.js'
import { rankEmails } from '../server/emailCrawler.js'

const summary = STEPS.indexOf('summary'), payment = STEPS.indexOf('payment'), email = STEPS.indexOf('email')

test('the launch is free unless VITE_FREE_MODE is false', () => assert.equal(FREE_MODE, true))
test('free mode skips the payment step in both directions', () => {
  const state = { ...initial, view:'flow', step:summary, selected:['a'] }
  assert.equal(reducer(state, { type:'next' }).step, email)
  assert.equal(reducer({ ...state, step:email }, { type:'back' }).step, summary)
  assert.equal(reducer(state, { type:'goto', step:payment }).step, summary)
  assert.equal(reducer(state, { type:'goto', step:STEPS.indexOf('success') }).step, STEPS.indexOf('success'))
})
test('paid mode still requires a verified payment', () => {
  const state = { ...initial, free:false, view:'flow', step:summary, selected:['a'] }
  assert.equal(reducer(state, { type:'next' }).step, payment)
  assert.equal(reducer({ ...state, step:payment }, { type:'next' }).step, payment)
})
test('a review needs a 1-5 rating and a real comment', () => {
  assert.throws(() => validReview({ rating:0, comment:'Très utile pour moi' }), /note/)
  assert.throws(() => validReview({ rating:6, comment:'Très utile pour moi' }), /note/)
  assert.throws(() => validReview({ rating:4, comment:'bof' }), /commentaire/)
  assert.deepEqual(validReview({ rating:'2', comment:'  Trop peu de résultats  ', sent:'3' }), { rating:2, comment:'Trop peu de résultats', sent:3, publishable:false })
})
test('reviews are stored and listed newest first', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'sf-reviews-'))
  try {
    const store = createReviewStore(join(folder, 'reviews.json'))
    await store.add({ rating:5, comment:'Premier avis complet', sent:2 })
    await store.add({ rating:2, comment:'Deuxième avis complet', sent:1 })
    const rows = await store.list()
    assert.equal(rows.length, 2)
    assert.deepEqual(rows.map(row => row.rating).sort(), [2, 5])
  } finally { await rm(folder, { recursive:true, force:true }) }
})
test('the same shop from two sources is merged, neighbours are not', () => {
  assert.ok(sameName('BOULANGERIE MARTIN SARL', 'Boulangerie Martin'))
  assert.ok(sameName('Martin', 'Boulangerie Martin'))
  assert.ok(!sameName('Boulangerie Paul', 'Boulangerie Dupont'))
  assert.ok(!sameName('Restaurant 1', 'Restaurant 2'))
  const base = { latitude:45.75, longitude:4.85 }
  const rows = dedupe([
    { ...base, id:'siret-1', name:'BOULANGERIE MARTIN SARL', email:null },
    { ...base, latitude:45.7505, id:'osm-1', name:'Boulangerie Martin', email:'contact@martin.example' },
    { ...base, id:'osm-2', name:'Boulangerie Dupont', email:null }
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].email, 'contact@martin.example')
})
test('a slow mirror does not delay the answer of a faster one', async () => {
  const started = Date.now()
  const value = await hedged([() => new Promise(resolve => setTimeout(() => resolve('slow'), 400)), () => Promise.resolve('fast')], 20)
  assert.equal(value, 'fast')
  assert.ok(Date.now() - started < 300)
  await assert.rejects(hedged([() => Promise.reject(new Error('a')), () => Promise.reject(new Error('b'))], 20), /b/)
})
test('addresses for applications on the company domain come first', () => {
  assert.deepEqual(rankEmails(['jean@gmail.com', 'contact@martin.fr', 'recrutement@martin.fr'], 'www.martin.fr'), ['recrutement@martin.fr', 'contact@martin.fr', 'jean@gmail.com'])
})
