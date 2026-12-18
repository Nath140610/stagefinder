import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { server } from '../server/index.js'
import { RETURN_PATHS } from '../server/payment.js'
import { initial, reducer, STEPS, selectionKey, readCheckoutReturn, restoreAfterCheckout } from '../src/state/flow.js'

const sessionId = 'cs_test_a1B2c3D4e5F6g7H8', ids = ['osm-node-2', 'siret-12300001']
const draft = { profile:{ ...initial.profile, name:'Léa' }, location:initial.location, companies:[{ id:ids[0] }, { id:ids[1] }], selected:ids, payment:{ sessionId, url:'https://checkout.stripe.com/c/pay/test', nonce:'a'.repeat(48), selectionKey:selectionKey(ids), status:'checkout' }, savedAt:Date.now() }

let base
before(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => new Promise(resolve => server.close(resolve)))

test('Stripe returns the buyer to the application, not to a dead-end page', () => {
  assert.equal(RETURN_PATHS.success, '/?checkout=success&session_id={CHECKOUT_SESSION_ID}')
  assert.equal(RETURN_PATHS.cancelled, '/?checkout=cancelled')
})
test('the return address is read for success, cancellation and the old /payment-return form', () => {
  assert.deepEqual(readCheckoutReturn(`?checkout=success&session_id=${sessionId}`), { status:'success', sessionId })
  assert.deepEqual(readCheckoutReturn('?checkout=cancelled'), { status:'cancelled' })
  assert.deepEqual(readCheckoutReturn(`?session_id=${sessionId}`), { status:'success', sessionId })
  assert.deepEqual(readCheckoutReturn('?cancelled=1'), { status:'cancelled' })
  for (const search of ['', '?checkout=success', '?checkout=success&session_id=<script>', '?checkout=autre']) assert.equal(readCheckoutReturn(search), null, search)
})
test('after a successful payment the order is restored at the payment step', () => {
  const value = restoreAfterCheckout(draft, readCheckoutReturn(`?checkout=success&session_id=${sessionId}`))
  const state = reducer({ ...initial, free:false, cv:{ name:'cv.pdf' } }, { type:'restore', value })
  assert.equal(state.view, 'flow')
  assert.equal(STEPS[state.step], 'payment')
  assert.equal(state.checkoutReturn, 'success')
  assert.equal(state.profile.name, 'Léa')
  assert.deepEqual(state.selected, ids)
  assert.equal(state.payment.sessionId, sessionId)
  assert.equal(state.cv, null)
  // Once Stripe confirms, the Google step opens for this selection.
  const paid = reducer(state, { type:'put', key:'payment', value:{ ...state.payment, status:'paid' } })
  assert.equal(STEPS[reducer(paid, { type:'next' }).step], 'email')
})
test('after a cancelled payment the order comes back at the payment step, still unpaid', () => {
  const state = reducer({ ...initial, free:false }, { type:'restore', value:restoreAfterCheckout(draft, { status:'cancelled' }) })
  assert.equal(STEPS[state.step], 'payment')
  assert.equal(state.checkoutReturn, 'cancelled')
  assert.equal(state.payment.status, 'checkout')
  assert.equal(reducer(state, { type:'next' }).step, state.step)
})
test('a return for another session restores the order without claiming that session', () => {
  assert.equal(restoreAfterCheckout(draft, { status:'success', sessionId:'cs_test_zzzzzzzzzzzzzzzz' }).checkoutReturn, null)
  assert.equal(restoreAfterCheckout(draft, null).checkoutReturn, null)
  assert.equal(restoreAfterCheckout(null, { status:'cancelled' }), null)
})
test('the server sends old /payment-return links into the application', async () => {
  const paid = await fetch(`${base}/payment-return?session_id=${sessionId}`, { redirect:'manual' })
  assert.equal(paid.status, 303)
  assert.equal(paid.headers.get('location'), `/?checkout=success&session_id=${sessionId}`)
  const cancelled = await fetch(`${base}/payment-return?cancelled=1`, { redirect:'manual' })
  assert.equal(cancelled.headers.get('location'), '/?checkout=cancelled')
  const forged = await fetch(`${base}/payment-return?session_id=%22%3E%3Cscript%3E`, { redirect:'manual' })
  assert.equal(forged.headers.get('location'), '/?checkout=cancelled')
})
test('the return address serves the application page', async () => {
  const response = await fetch(`${base}/?checkout=success&session_id=${sessionId}`)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /text\/html/)
  assert.match(await response.text(), /<div id="root">/)
})
test('the payment step explains the return and shows a cancelled payment', async () => {
  const vite = await createServer({ server:{ middlewareMode:true, hmr:false }, appType:'custom', logLevel:'silent' })
  try {
    const { default:Payment } = await vite.ssrLoadModule('/src/features/flow/Payment.jsx')
    const render = state => renderToStaticMarkup(React.createElement(Payment, { s:{ ...initial, ...state }, d:() => {} }))
    assert.match(render({ selected:ids }), /te ramène ici automatiquement/)
    const cancelled = render({ selected:ids, payment:draft.payment, checkoutReturn:'cancelled' })
    assert.match(cancelled, /Paiement annulé/)
    assert.match(cancelled, /Reprendre le paiement Stripe/)
    assert.match(render({ selected:ids, payment:draft.payment, checkoutReturn:'success' }), /Vérification du paiement/)
  } finally { await vite.close() }
})
