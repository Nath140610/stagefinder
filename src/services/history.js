// Sent applications are kept in this browser, filed under the Google account
// that sent them, so the person can come back another day and see where they stand.
const KEY = 'stagefinder-history'
const MAX_PER_ACCOUNT = 300
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const write = value => { try { localStorage.setItem(KEY, JSON.stringify(value)) } catch {} }
const accountKey = email => String(email || '').trim().toLowerCase()
const recordKey = application => `${application.gmailMessageId || ''}|${application.companyId}|${application.sentAt}`

export function loadHistory(email) {
  if (typeof localStorage === 'undefined' || !accountKey(email)) return []
  const rows = read()[accountKey(email)]?.applications
  return Array.isArray(rows) ? rows : []
}

// Newer copies of a record (status changed, open seen) replace older ones.
export function saveHistory(email, applications) {
  if (typeof localStorage === 'undefined' || !accountKey(email) || !Array.isArray(applications) || !applications.length) return
  const all = read(), merged = new Map(loadHistory(email).map(row => [recordKey(row), row]))
  for (const application of applications) if (application?.companyId && application.sentAt) merged.set(recordKey(application), application)
  const rows = [...merged.values()].sort((a, b) => String(b.sentAt).localeCompare(String(a.sentAt))).slice(0, MAX_PER_ACCOUNT)
  all[accountKey(email)] = { applications:rows, updatedAt:Date.now() }
  write(all)
}

export const hasHistory = () => typeof localStorage !== 'undefined' && Object.values(read()).some(entry => entry?.applications?.length)

export const gmailThreadUrl = (email, application) => application?.gmailThreadId
  ? `https://mail.google.com/mail/?authuser=${encodeURIComponent(email || '')}#all/${encodeURIComponent(application.gmailThreadId)}`
  : `https://mail.google.com/mail/?authuser=${encodeURIComponent(email || '')}#search/${encodeURIComponent(`to:${application?.recipientEmail || application?.companyEmail || ''}`)}`
