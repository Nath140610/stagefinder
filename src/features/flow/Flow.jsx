import { useEffect, useState } from 'react'
import Logo from '../../components/Logo.jsx'
import { Button, Icon } from '../../components/ui.jsx'
import { STEPS } from '../../state/flow.js'
import { Profile, Location, Companies } from './Steps1.jsx'
import { Summary, EmailConnect, Preparation, Success } from './Steps2.jsx'
import Payment from './Payment.jsx'
import Dashboard from '../dashboard/Dashboard.jsx'
import Review from '../review/Review.jsx'
import { reviewDue, pendingSentCount } from '../../services/review.js'
import { saveHistory } from '../../services/history.js'

export default function Flow({ s, d }) {
  const id = STEPS[s.step], p = { s, d }
  // A review promised for an earlier sending comes before a new search.
  const [owesReview, setOwesReview] = useState(() => s.free && s.step === 0 && reviewDue())
  // Each step starts at its heading, not where the previous step was scrolled to under the sticky header.
  useEffect(() => { window.scrollTo({ top:0, behavior:'instant' }) }, [id])
  useEffect(() => { saveHistory(s.emailAccount?.email, s.applications) }, [s.applications, s.emailAccount?.email])
  const profileComplete = Boolean(
    s.profile.name.trim() && s.profile.level.trim() && s.profile.domain &&
    s.profile.start && s.profile.end && s.profile.end >= s.profile.start &&
    s.profile.description.trim()
  )
  const locationComplete = Boolean(s.location.city.trim() && s.location.radius > 0 && s.location.latitude != null && s.location.longitude != null)
  const cannotContinue =
    (id === 'profile' && !profileComplete) ||
    (id === 'location' && !locationComplete) ||
    (id === 'companies' && !s.selected.length) ||
    (id === 'prepare' && !s.prepared) ||
    (id === 'summary' && s.free && !s.reviewPledge)
  const body = { profile:<Profile {...p}/>, location:<Location {...p}/>, companies:<Companies {...p}/>, summary:<Summary {...p}/>, payment:<Payment {...p}/>, email:<EmailConnect {...p}/>, prepare:<Preparation {...p}/>, success:<Success s={s} d={d} onNext={()=>d({type:'next'})}/>, dashboard:<Dashboard s={s} d={d}/> }[id]
  const hideNav = id === 'success' || id === 'dashboard' || id === 'email' || id === 'payment'
  if (owesReview) return (
    <div className="flow">
      <header className="top"><Logo /></header>
      <main className="stage fwd"><h2>Avant une nouvelle recherche</h2><p className="sub">Lors de ta dernière utilisation, tu t’es engagé à laisser un avis en échange de la gratuité. Ça prend une minute.</p>
        <Review sent={pendingSentCount()} onDone={() => setOwesReview(false)} /></main>
    </div>)
  return (
    <div className="flow">
      <header className="top"><Logo />{!hideNav && <div className="progress"><i style={{ width: `${(s.step+1) / STEPS.indexOf('success') * 100}%` }} /></div>}</header>
      <main key={id} className={`stage ${s.dir>0?'fwd':'back'}`}>{body}</main>
      {!hideNav && <footer className="nav">{!(id === 'summary' && s.payment?.status === 'paid') ? <Button variant="ghost" onClick={()=>d({type:'back'})}>Retour</Button> : <span />}
        <Button disabled={cannotContinue} onClick={()=>d({type:'next'})}>{id === 'location' ? <>Trouver les bonnes pistes <Icon name="arrow" /></> : 'Continuer'}</Button></footer>}
    </div>)
}
