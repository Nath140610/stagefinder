import { useEffect, useReducer, useState } from 'react'
import { reducer, initial, readCheckoutReturn, restoreAfterCheckout } from './state/flow.js'
import Landing from './features/landing/Landing.jsx'
import Flow from './features/flow/Flow.jsx'
import { restoreCheckoutDraft } from './features/flow/Payment.jsx'
import { trackEvent } from './services/analytics.js'
import Admin from './features/admin/Admin.jsx'
import History from './features/history/History.jsx'
import LegalPage, { LEGAL_PATHS } from './features/legal/Legal.jsx'
export default function App() {
  const [s, d] = useReducer(reducer, initial)
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '')
  const isAdmin = path === '/admin', isLegal = Boolean(LEGAL_PATHS[path])
  // Read once: the address is cleaned below, and effects may run twice in development.
  const [checkoutReturn] = useState(() => isAdmin || isLegal ? null : readCheckoutReturn(window.location.search))
  useEffect(() => {
    if (isAdmin || isLegal) return
    // Back from Stripe: drop ?checkout=… (and /payment-return) so a reload starts clean.
    if (checkoutReturn || path === '/payment-return') window.history.replaceState(null, '', '/')
    const draft = restoreAfterCheckout(restoreCheckoutDraft(), checkoutReturn)
    if (draft) d({ type:'restore', value:draft })
    trackEvent('visit')
  }, [isAdmin, isLegal, checkoutReturn])
  useEffect(() => {
    if (isAdmin || s.view !== 'flow') return
    trackEvent('flow_started')
    if (s.step >= 3) trackEvent('form_completed')
    if (s.step === 4) trackEvent('payment_viewed')
  }, [isAdmin, s.view, s.step])
  if (isLegal) return <LegalPage path={path} />
  if (isAdmin) return <Admin />
  if (s.view === 'history') return <History d={d} />
  return s.view === 'landing' ? <Landing onStart={() => d({ type:'start' })} onHistory={() => d({ type:'history' })} /> : <Flow s={s} d={d} />
}
