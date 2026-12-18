import { useState } from 'react'
import { Button } from '../../components/ui.jsx'
import { markReviewDone, submitReview } from '../../services/review.js'

const LABELS = ['', 'Décevant', 'Moyen', 'Correct', 'Bien', 'Excellent']

// Any rating is accepted: the review is the counterpart of the free service, not a compliment.
export default function Review({ sent = 0, title = 'Ton avis sur Stage Finder', intro, onDone }) {
  const [rating, setRating] = useState(0), [comment, setComment] = useState(''), [publishable, setPublishable] = useState(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const valid = rating >= 1 && comment.trim().length >= 10
  const send = async event => {
    event.preventDefault()
    if (!valid || busy) return
    setBusy(true); setError('')
    try {
      await submitReview({ rating, comment:comment.trim(), sent, publishable })
      markReviewDone(); onDone?.()
    } catch (reason) {
      // Our own outage must not lock the person out: the promise counts as kept.
      if (!reason.status || reason.status >= 500) { markReviewDone(); onDone?.(); return }
      setError(reason.message)
    } finally { setBusy(false) }
  }
  return <form className="card review-card" onSubmit={send}>
    <span className="eyebrow">Gratuit pendant le lancement</span>
    <h3>{title}</h3>
    <p>{intro || 'Le service est gratuit en échange d’un avis honnête, positif ou négatif. Il nous sert à améliorer le site et n’est jamais affiché avec ton nom.'}</p>
    <div className="review-stars" role="radiogroup" aria-label="Note sur 5">
      {[1, 2, 3, 4, 5].map(value => <button type="button" key={value} role="radio" aria-checked={rating === value} aria-label={`${value} sur 5 · ${LABELS[value]}`} className={value <= rating ? 'on' : ''} onClick={() => setRating(value)}>★</button>)}
      <span>{rating ? LABELS[rating] : 'Choisis une note'}</span>
    </div>
    <label htmlFor="review-comment">Ton commentaire</label>
    <textarea id="review-comment" rows="4" maxLength="1000" value={comment} onChange={event => setComment(event.target.value)} placeholder="Ce qui t’a aidé, ce qui t’a manqué, ce qu’on devrait améliorer…" />
    <small>{comment.trim().length < 10 ? `Encore ${10 - comment.trim().length} caractère${10 - comment.trim().length > 1 ? 's' : ''} au minimum.` : `${comment.length}/1000`}</small>
    <label className="review-consent"><input type="checkbox" checked={publishable} onChange={event => setPublishable(event.target.checked)} /><span>J’accepte que ma note, mon commentaire et la date soient affichés sur la page d’accueil, sans mon nom. N’écris ni nom ni coordonnées.</span></label>
    {error && <p className="auth-error" role="alert">{error}</p>}
    <Button disabled={!valid || busy}>{busy ? 'Envoi…' : 'Envoyer mon avis'}</Button>
  </form>
}
