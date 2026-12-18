import { randomBytes } from 'node:crypto'
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { supabaseConfigured } from './database.js'

// Reviews are kept 24 months, as announced in the privacy policy.
export const REVIEW_RETENTION_MS = 24 * 30.44 * 24 * 3600 * 1000

export function validReview(input) {
  const rating = Number(input?.rating), comment = typeof input?.comment === 'string' ? input.comment.trim().replace(/\s+\n/g, '\n') : ''
  const sent = Math.max(0, Math.min(1000, Math.floor(Number(input?.sent) || 0)))
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('Choisis une note entre 1 et 5.')
  if (comment.length < 10 || comment.length > 1000) throw new Error('Écris un commentaire de 10 à 1000 caractères.')
  return { rating, comment, sent, publishable:input?.publishable === true }
}
// Test rows ([TEST] ...) are never shown to visitors.
const isTest = row => /^\s*\[test\]/i.test(row.comment || '')

function supabaseStore(url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SECRET_KEY) {
  const base = `${String(url).trim().replace(/\/+$/, '')}/rest/v1/reviews`
  const headers = { apikey:key, ...(String(key).startsWith('eyJ') ? { authorization:`Bearer ${key}` } : {}) }
  const call = async (query, options = {}) => {
    const response = await fetch(`${base}${query}`, { ...options, signal:AbortSignal.timeout(8000), headers:{ ...headers, ...options.headers } })
    if (!response.ok) throw new Error(`Supabase reviews : ${response.status} ${(await response.text()).slice(0, 200)}`)
    return response
  }
  return {
    async add(review) {
      const row = { rating:review.rating, comment:review.comment, sent_count:review.sent, publishable:review.publishable }
      const post = body => call('', { method:'POST', headers:{ 'content-type':'application/json', prefer:'return=minimal' }, body:JSON.stringify(body) })
      try { await post(row) }
      catch (error) {
        // Database not migrated yet: keep the review, unpublished.
        if (!error.message.includes('publishable')) throw error
        console.error('Colonne reviews.publishable absente : exécute supabase/schema.sql pour la créer.')
        const { publishable, ...rest } = row
        await post(rest)
      }
    },
    async published(limit = 500) {
      try {
        const rows = await (await call(`?select=created_at,rating,comment&publishable=eq.true&created_at=gte.${new Date(Date.now() - REVIEW_RETENTION_MS).toISOString()}&order=created_at.desc&limit=${limit}`)).json()
        return rows.map(row => ({ createdAt:Date.parse(row.created_at), rating:row.rating, comment:row.comment }))
      } catch (error) { if (error.message.includes('publishable')) return []; throw error }
    },
    async list(limit = 100) {
      const cutoff = new Date(Date.now() - REVIEW_RETENTION_MS).toISOString()
      await call(`?created_at=lt.${cutoff}`, { method:'DELETE', headers:{ prefer:'return=minimal' } }).catch(() => {})
      const rows = await (await call(`?select=created_at,rating,comment,sent_count&order=created_at.desc&limit=${limit}`)).json()
      return rows.map(row => ({ createdAt:Date.parse(row.created_at), rating:row.rating, comment:row.comment, sent:row.sent_count }))
    }
  }
}

function fileStore(path) {
  let queue = Promise.resolve()
  const load = () => readFile(path, 'utf8').then(JSON.parse).catch(error => { if (error.code === 'ENOENT') return []; throw error })
  return {
    add(review) {
      queue = queue.catch(() => {}).then(async () => {
        const rows = (await load()).filter(row => row.createdAt > Date.now() - REVIEW_RETENTION_MS)
        rows.push({ createdAt:Date.now(), ...review })
        await mkdir(dirname(path), { recursive:true })
        const temporary = `${path}.${randomBytes(6).toString('hex')}.tmp`
        await writeFile(temporary, JSON.stringify(rows), { mode:0o600 })
        await rename(temporary, path)
      })
      return queue
    },
    async published(limit = 500) {
      return (await load()).filter(row => row.publishable && row.createdAt > Date.now() - REVIEW_RETENTION_MS).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit)
        .map(({ createdAt, rating, comment }) => ({ createdAt, rating, comment }))
    },
    async list(limit = 100) {
      return (await load()).filter(row => row.createdAt > Date.now() - REVIEW_RETENTION_MS).sort((a, b) => b.createdAt - a.createdAt).slice(0, limit)
    }
  }
}

export function createReviewStore(file) {
  return !file && !process.env.ANALYTICS_DATA_FILE && supabaseConfigured() ? supabaseStore()
    : fileStore(file || (process.env.ANALYTICS_DATA_FILE ? resolve(dirname(process.env.ANALYTICS_DATA_FILE), 'reviews.json') : resolve(process.cwd(), 'data/reviews.json')))
}

let store
export const reviews = () => store ||= createReviewStore()

// What visitors see: every review its author agreed to show, good or bad, newest first.
let publicCache = { time:0, value:null }
export async function publicReviews(now = Date.now()) {
  if (publicCache.value && now - publicCache.time < 60_000) return publicCache.value
  const rows = (await reviews().published()).filter(row => !isTest(row))
  const value = { count:rows.length, average:rows.length ? Math.round(rows.reduce((sum, row) => sum + row.rating, 0) / rows.length * 10) / 10 : null, items:rows.slice(0, 6) }
  publicCache = { time:now, value }
  return value
}
export const resetPublicReviews = () => { publicCache = { time:0, value:null } }

export async function reviewSummary() {
  const rows = await reviews().list()
  return { count:rows.length, average:rows.length ? Math.round(rows.reduce((sum, row) => sum + row.rating, 0) / rows.length * 10) / 10 : null, items:rows }
}
