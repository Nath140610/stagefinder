import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createAnalyticsStore } from '../server/analytics.js'
import { createSupabaseBackend, TRACKER_RETENTION_MS } from '../server/database.js'

const GIF = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64')
let base, server, dir, previousFile

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'stagefinder-tracking-'))
  previousFile = process.env.ANALYTICS_DATA_FILE
  process.env.ANALYTICS_DATA_FILE = join(dir, 'analytics.json')
  const { api } = await import('../server/api.js')
  server = http.createServer((request, response) => api(request, response, () => { response.writeHead(404); response.end() }))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  base = `http://127.0.0.1:${server.address().port}`
})
after(async () => {
  await new Promise(resolve => server.close(resolve))
  if (previousFile == null) delete process.env.ANALYTICS_DATA_FILE; else process.env.ANALYTICS_DATA_FILE = previousFile
  await rm(dir, { recursive:true, force:true })
})

const post = (path, value) => fetch(base + path, { method:'POST', headers:{ origin:base, 'content-type':'application/json' }, body:JSON.stringify(value) })
const status = async token => (await (await post('/api/tracking/status', { tokens:[token] })).json()).trackers[0]
const settle = () => new Promise(resolve => setTimeout(resolve, 50))

test('the pixel is a transparent, uncached GIF that never reveals whether a token exists', async () => {
  const [{ token }] = (await (await post('/api/tracking/register', { applications:[{ id:'siret-1' }] })).json()).trackers
  const responses = []
  for (const path of [token, 'b'.repeat(32), 'not-a-token', 'x'.repeat(500), '%00']) {
    const response = await fetch(`${base}/api/tracking/pixel/${path}`)
    responses.push({ status:response.status, type:response.headers.get('content-type'), cache:response.headers.get('cache-control'), corp:response.headers.get('cross-origin-resource-policy'), body:Buffer.from(await response.arrayBuffer()) })
  }
  for (const response of responses) {
    assert.equal(response.status, 200)
    assert.equal(response.type, 'image/gif')
    assert.match(response.cache, /no-store/)
    assert.equal(response.corp, 'cross-origin')
    assert.deepEqual(response.body, GIF)
  }
  assert.equal((await fetch(`${base}/api/tracking/pixel/${token}`, { method:'POST' })).status, 405)
})

test('opens record the first load, the last load and a count, ignoring repeats and scanners', async () => {
  const [{ token }] = (await (await post('/api/tracking/register', { applications:[{ id:'siret-2' }] })).json()).trackers
  assert.equal((await status(token)).opens, 0)
  const head = await fetch(`${base}/api/tracking/pixel/${token}`, { method:'HEAD' })
  assert.equal(head.status, 200)
  await fetch(`${base}/api/tracking/pixel/${token}`, { headers:{ 'sec-purpose':'prefetch' } }).then(response => response.arrayBuffer())
  await settle()
  assert.equal((await status(token)).opens, 0, 'HEAD and prefetch are not opens')
  await fetch(`${base}/api/tracking/pixel/${token}`).then(response => response.arrayBuffer())
  await fetch(`${base}/api/tracking/pixel/${token}`).then(response => response.arrayBuffer())
  await settle()
  const tracker = await status(token)
  assert.equal(tracker.opens, 1, 'the same client loading twice in a row counts once')
  assert.ok(tracker.openedAt)
  assert.ok(tracker.lastOpenedAt)
  assert.equal(Object.keys(tracker).sort().join(), 'lastOpenedAt,openedAt,opens,token')
})

test('tokens are unguessable and unique per application', async () => {
  const applications = Array.from({ length:50 }, (_, index) => ({ id:`osm-node-${index}` }))
  const trackers = (await (await post('/api/tracking/register', { applications })).json()).trackers
  assert.equal(new Set(trackers.map(tracker => tracker.token)).size, 50)
  for (const tracker of trackers) assert.match(tracker.token, /^[a-zA-Z0-9_-]{32}$/)
  assert.deepEqual(trackers.map(tracker => tracker.applicationId), applications.map(application => application.id))
})

test('an unknown token never triggers a database write', async () => {
  let saves = 0
  const store = createAnalyticsStore(null, { name:'test', load:async () => ({}), save:async () => { saves++ } })
  assert.equal(await store.trackOpen('c'.repeat(32)), false)
  assert.equal(await store.trackOpen('short'), false)
  assert.equal(saves, 0)
})

test('tracking tokens past their retention are ignored and erased', async () => {
  const now = Date.now(), old = now - TRACKER_RETENTION_MS - 86400000
  const trackers = { ['o'.repeat(32)]:{ createdAt:old, openedAt:null, opens:0 }, ['n'.repeat(32)]:{ createdAt:now, openedAt:null, opens:0 } }
  let saved
  const store = createAnalyticsStore(null, { name:'test', load:async () => ({ trackers }), save:async data => { saved = structuredClone(data) } })
  assert.equal(await store.trackOpen('o'.repeat(32)), false)
  assert.deepEqual((await store.trackerStatuses(['o'.repeat(32), 'n'.repeat(32)])).map(tracker => tracker.token), ['n'.repeat(32)])
  assert.equal(await store.purgeTrackers(), 1)
  assert.deepEqual(Object.keys(saved.trackers), ['n'.repeat(32)])
})

function fakeSupabase({ withoutLastOpen = false } = {}) {
  const tables = {}, calls = []
  const handler = async (url, options = {}) => {
    const parsed = new URL(url), table = parsed.pathname.split('/').pop()
    calls.push({ method:options.method || 'GET', table, url:parsed })
    if (options.method === 'POST') {
      const rows = JSON.parse(options.body)
      if (withoutLastOpen && table === 'trackers' && rows.some(row => 'last_opened_at' in row)) return new Response(`{"code":"PGRST204","message":"Could not find the 'last_opened_at' column of 'trackers' in the schema cache"}`, { status:400 })
      const key = parsed.searchParams.get('on_conflict'), stored = tables[table] ||= new Map()
      for (const row of rows) stored.set(row[key], row)
      return new Response(null, { status:201 })
    }
    if (options.method === 'DELETE') {
      const [column, filter] = [...parsed.searchParams.entries()][0]
      for (const [id, row] of tables[table] || []) if (Date.parse(row[column]) < Date.parse(filter.slice(3))) tables[table].delete(id)
      return new Response(null, { status:204 })
    }
    return Response.json([...(tables[table]?.values() || [])])
  }
  return { tables, calls, handler }
}
async function withFake(options, run) {
  const fake = fakeSupabase(options), realFetch = globalThis.fetch, realError = console.error
  globalThis.fetch = fake.handler
  console.error = () => {}
  try { await run(fake) } finally { globalThis.fetch = realFetch; console.error = realError }
}
const open = () => createAnalyticsStore(null, createSupabaseBackend('https://projet.supabase.co', 'sb_secret_test'))

test('the last open survives a restart through Supabase', () => withFake({}, async fake => {
  const [{ token }] = await open().registerTrackers([{ id:'a' }])
  const store = open()
  await store.trackOpen(token)
  assert.ok(fake.tables.trackers.get(token).last_opened_at)
  const [restored] = await open().trackerStatuses([token])
  assert.equal(restored.opens, 1)
  assert.equal(restored.lastOpenedAt, restored.openedAt)
}))

test('a database without the last-open column keeps recording opens', () => withFake({ withoutLastOpen:true }, async fake => {
  const store = open()
  const [{ token }] = await store.registerTrackers([{ id:'a' }])
  await store.trackOpen(token)
  const row = fake.tables.trackers.get(token)
  assert.equal(row.opens, 1)
  assert.ok(row.opened_at)
  assert.equal('last_opened_at' in row, false)
}))

test('tracking tokens are erased after 6 months, statistics after 13', () => withFake({}, async fake => {
  const sevenMonths = new Date(Date.now() - 213 * 86400000).toISOString()
  fake.tables.trackers = new Map([['t'.repeat(32), { token:'t'.repeat(32), created_at:sevenMonths, opened_at:null, opens:0 }]])
  fake.tables.visits = new Map([['v', { flow_id:'v', visited_at:sevenMonths }]])
  const store = open()
  assert.equal((await store.stats()).visits, 1)
  assert.equal(fake.tables.trackers.size, 0)
  assert.deepEqual(await store.trackerStatuses(['t'.repeat(32)]), [])
}))

test('a running server purges expired tokens in the database before registering new ones', () => withFake({}, async fake => {
  const store = open()
  await store.ready()
  fake.calls.length = 0
  await store.registerTrackers([{ id:'a' }])
  const purge = fake.calls.find(call => call.method === 'DELETE')
  assert.equal(purge?.table, 'trackers')
  assert.match(purge.url.search, /created_at=lt\./)
}))
