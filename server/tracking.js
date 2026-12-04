import { analytics } from './analytics.js'
import { clientAddress } from './clientAddress.js'

const TRANSPARENT_GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64')
const PIXEL_HEADERS = { 'content-type':'image/gif', 'content-length':String(TRANSPARENT_GIF.length), 'cache-control':'no-store, no-cache, must-revalidate, max-age=0, private', pragma:'no-cache', expires:'0', 'x-content-type-options':'nosniff', 'cross-origin-resource-policy':'cross-origin', 'referrer-policy':'no-referrer' }
const PIXEL_PATH = '/api/tracking/pixel/'
// Loads counted per address and minute; beyond that the image is still served but not counted.
const PIXEL_LIMIT = 60
// A client often fetches the same image twice in a row: count it once.
const REPEAT_WINDOW = 30000
const rates = new Map(), recentLoads = new Map()

function allowedOrigin(request) {
  const origin = request.headers.origin
  if (!origin) return false
  try { return new URL(origin).host === request.headers.host || origin === process.env.TRACKING_ALLOWED_ORIGIN }
  catch { return false }
}
function json(request, response, status, value) {
  const headers = { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', vary:'Origin' }
  if (allowedOrigin(request)) headers['access-control-allow-origin'] = request.headers.origin
  response.writeHead(status, headers)
  response.end(JSON.stringify(value))
}
async function body(request) {
  let raw = ''
  for await (const chunk of request) {
    raw += chunk.toString('utf8')
    if (raw.length > 20000) throw new Error('Requête trop volumineuse.')
  }
  return JSON.parse(raw)
}
function sweep(map, now, age, always = false) {
  if (!always && map.size < 1000) return
  for (const [key, value] of map) if (now - (value.start ?? value) >= age) map.delete(key)
}
// Addresses leave memory about a minute after their last request, as the privacy policy says, even on a quiet server.
setInterval(() => { const now = Date.now(); sweep(rates, now, 60000, true); sweep(recentLoads, now, REPEAT_WINDOW, true) }, 10000).unref()
function limited(request, max, path = request.url?.split('?')[0]) {
  const key = `${clientAddress(request)}:${path}`, now = Date.now()
  sweep(rates, now, 60000)
  const record = rates.get(key)
  if (!record || now - record.start >= 60000) { rates.set(key, { start:now, count:1 }); return false }
  record.count++
  return record.count > max
}

// HEAD requests and browser prefetches come from scanners or previews, not from someone viewing the message.
// Image proxies (Gmail, Apple Mail Privacy Protection) and antivirus filters can still load the image
// without anyone reading: an open is only ever reported as possible.
function countedLoad(request, token) {
  if (request.method !== 'GET' || !/^[a-zA-Z0-9_-]{32}$/.test(token)) return false
  if (/prefetch|prerender/i.test(`${request.headers['sec-purpose'] || ''} ${request.headers.purpose || ''} ${request.headers['x-moz'] || ''}`)) return false
  if (limited(request, PIXEL_LIMIT, PIXEL_PATH)) return false
  const now = Date.now(), key = `${clientAddress(request)}:${token}`
  sweep(recentLoads, now, REPEAT_WINDOW)
  if (now - (recentLoads.get(key) ?? -Infinity) < REPEAT_WINDOW) return false
  recentLoads.set(key, now)
  return true
}

export async function handleTracking(request, response, pathname) {
  if (pathname.startsWith(PIXEL_PATH)) {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { allow:'GET, HEAD' }); return response.end() }
    // Same image, same headers and no waiting for the database, whether the token exists or not.
    response.writeHead(200, PIXEL_HEADERS)
    response.end(request.method === 'HEAD' ? undefined : TRANSPARENT_GIF)
    if (countedLoad(request, pathname.slice(PIXEL_PATH.length))) analytics.trackOpen(pathname.slice(PIXEL_PATH.length)).catch(() => {})
    return
  }
  if (!['/api/tracking/register','/api/tracking/status'].includes(pathname)) return json(request, response, 404, { error:'Service introuvable.' })
  if (request.method === 'OPTIONS') {
    if (!allowedOrigin(request)) { response.writeHead(403); return response.end() }
    response.writeHead(204, { 'access-control-allow-origin':request.headers.origin, 'access-control-allow-methods':'POST', 'access-control-allow-headers':'content-type', vary:'Origin', 'access-control-max-age':'600' })
    return response.end()
  }
  if (request.method !== 'POST') return json(request, response, 405, { error:'Méthode non autorisée.' })
  if (!allowedOrigin(request)) return json(request, response, 403, { error:'Origine non autorisée.' })
  if (!request.headers['content-type']?.startsWith('application/json')) return json(request, response, 415, { error:'JSON requis.' })
  if (limited(request, pathname.endsWith('register') ? 10 : 30)) return json(request, response, 429, { error:'Trop de requêtes.' })
  try {
    const input = await body(request)
    if (pathname.endsWith('register')) return json(request, response, 200, { trackers:await analytics.registerTrackers(input.applications) })
    if (!Array.isArray(input.tokens) || input.tokens.length > 100) throw new Error('Liste des pixels invalide.')
    return json(request, response, 200, { trackers:await analytics.trackerStatuses(input.tokens) })
  } catch (error) { return json(request, response, 400, { error:error.message || 'Suivi indisponible.' }) }
}
