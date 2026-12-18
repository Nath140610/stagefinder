// The free launch asks for one review after each sending. The promise is kept
// in this browser, so closing the tab does not skip it.
const KEY = 'stagefinder-review'
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const write = value => { try { localStorage.setItem(KEY, JSON.stringify(value)) } catch {} }
export const reviewDue = () => typeof localStorage !== 'undefined' && read().due === true
export const markReviewDue = sent => write({ due:true, sent, since:Date.now() })
export const markReviewDone = () => write({ due:false, doneAt:Date.now() })
export const pendingSentCount = () => read().sent || 0

export async function submitReview({ rating, comment, sent, publishable = false }) {
  const response = await fetch('/api/review', { method:'POST', headers:{ 'content-type':'application/json' }, body:JSON.stringify({ rating, comment, sent, publishable }) })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(result.error || 'Avis impossible à enregistrer.'), { status:response.status })
  return result
}

export async function fetchPublicReviews() {
  const response = await fetch('/api/reviews', { headers:{ accept:'application/json' } })
  if (!response.ok) return { count:0, average:null, items:[] }
  return response.json()
}
