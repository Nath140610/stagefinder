export const STEPS = ['profile','location','companies','summary','payment','email','prepare','success','dashboard']
export const selectionKey = selected => [...selected].sort().join('|')
// Launch phase: the service is free, in exchange for a review after sending.
// Set VITE_FREE_MODE=false (and rebuild) to bring the payment step back.
export const FREE_MODE = import.meta.env?.VITE_FREE_MODE !== 'false'
const unlocked = s => s.free || (s.payment?.status === 'paid' && s.payment.selectionKey === selectionKey(s.selected))
const PAYMENT = STEPS.indexOf('payment')
const SESSION_ID = /^cs_(?:test_|live_)?[a-zA-Z0-9]{10,100}$/
// Reads the address Stripe sends the buyer back to (also the old /payment-return form).
export function readCheckoutReturn(search) {
  const params = new URLSearchParams(search || '')
  const checkout = params.get('checkout'), sessionId = params.get('session_id') || ''
  if (checkout === 'cancelled' || (!checkout && params.has('cancelled'))) return { status:'cancelled' }
  if ((checkout === 'success' || !checkout) && SESSION_ID.test(sessionId)) return { status:'success', sessionId }
  return null
}
// The saved order comes back at the payment step; PDFs only lived in memory.
export function restoreAfterCheckout(draft, back) {
  if (!draft?.payment?.sessionId) return null
  const matches = back && (!back.sessionId || back.sessionId === draft.payment.sessionId)
  return { ...draft, checkoutReturn:matches ? back.status : null }
}
export const initial = { view:'landing', step:0, dir:1,
  profile:{ name:'', level:'', domain:'', start:'', end:'', description:'' },
  location:{ city:'Paris', radius:10, latitude:null, longitude:null, keyword:'' }, companies:[], selected:[], applications:[], cv:null, letter:null, emailProvider:null, emailAccount:null, prepared:false, testEmailSent:false, payment:null, checkoutReturn:null, free:FREE_MODE, reviewPledge:false }
export function reducer(s, a) {
  switch (a.type) {
    case 'start': return { ...s, view:'flow', step:0, dir:1, historyMode:false }
    case 'history': return { ...s, view:'history' }
    case 'openHistory': return { ...s, view:'flow', step:STEPS.indexOf('dashboard'), dir:1, historyMode:true, applications:a.applications, emailAccount:a.account, emailProvider:'Google' }
    case 'home': return { ...initial, free:s.free }
    case 'restore': return { ...s, checkoutReturn:null, ...a.value, view:'flow', step:STEPS.indexOf('payment'), dir:1, emailAccount:null, emailProvider:null, cv:null, letter:null, applications:[] }
    case 'next': {
      let target = Math.min(s.step+1, STEPS.length-1)
      if (s.free && target === PAYMENT) target++
      if (STEPS[target] === 'email' && !unlocked(s)) return s
      return { ...s, step:target, dir:1 }
    }
    case 'back': {
      if (!s.free && s.payment?.status === 'paid' && s.step <= STEPS.indexOf('summary')) return s
      if (s.step === 0) return { ...s, view:'landing' }
      const target = s.free && s.step - 1 === PAYMENT ? PAYMENT - 1 : s.step - 1
      return { ...s, step:target, dir:-1 }
    }
    case 'set': return { ...s, [a.key]: { ...s[a.key], ...a.value } }
    case 'put': return { ...s, [a.key]: a.value, ...(a.key === 'selected' ? { payment:null } : {}) }
    case 'company': return { ...s, companies:s.companies.map(company=>company.id===a.value.id?a.value:company) }
    case 'goto': {
      let target = Math.max(0, Math.min(a.step, STEPS.length-1))
      if (s.free && target === PAYMENT) target = PAYMENT - 1
      if (!s.free && s.payment?.status === 'paid' && target < STEPS.indexOf('summary')) return { ...s, step:STEPS.indexOf('summary'), dir:-1 }
      if (target > PAYMENT && !unlocked(s)) return { ...s, step:PAYMENT, dir:-1 }
      return { ...s, step:target, dir:a.step < s.step ? -1 : 1 }
    }
    case 'toggle': return { ...s, payment:null, prepared:false, testEmailSent:false, selected: s.selected.includes(a.id) ? s.selected.filter(i=>i!==a.id) : [...s.selected, a.id] }
    default: return s
  }
}
