import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { apply, inject } from '../index.js'
import { emptyBoard } from '../lib/board-store.js'

const API = '/dsh-task-board/api'

function makeRequest(method, url, body, headers = {}) {
  const chunks = body === undefined ? [] : [Buffer.from(body)]
  const req = Readable.from(chunks)
  req.method = method
  req.url = url
  req.headers = { ...headers }
  return req
}

function makeResponse() {
  return {
    writableEnded: false,
    status: 0,
    headers: {},
    body: null,
    writeHead(status, headers) {
      this.status = status
      this.headers = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]))
    },
    end(body) {
      this.body = body === undefined ? '' : String(body)
      this.writableEnded = true
    },
  }
}

test('Host apply registers one authenticated prefix route with a disposer', () => {
  assert.deepEqual(Array.from(inject), ['webServer', 'connection'])
  let registered = null
  let disposeCalls = 0
  const ctx = {
    webServer: { register(route) { registered = route; return () => { disposeCalls += 1 } } },
    connection: {},
    effect(setup) { return setup() },
  }
  apply(ctx)
  assert.equal(registered.kind, 'prefix')
  assert.equal(registered.path, API)
  assert.equal(registered.auth, undefined, 'WebServer defaults the route to required authentication')
  assert.equal(typeof registered.handler, 'function')
  assert.equal(disposeCalls, 0)
})

test('legacy Connection.requestRejection guards the route before dispatch on older DSH runtimes', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-task-board-legacy-auth-'))
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = home
  t.after(async () => {
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    await rm(home, { recursive: true, force: true })
  })

  let route = null
  let guardCalls = 0
  const ctx = {
    webServer: { register(value) { route = value; return () => {} } },
    connection: {
      requestRejection(request) {
        guardCalls += 1
        assert.equal(typeof request.headers, 'object')
        return request.headers.authorization === 'Bearer legacy-ok' ? undefined : 401
      },
    },
    effect(setup) { return setup() },
  }
  apply(ctx)
  t.after(() => { route = null })

  async function call(method, headers = {}) {
    const res = makeResponse()
    await route.handler(makeRequest(method, `${API}/board`, undefined, headers), res)
    return res
  }

  const denied = await call('GET')
  assert.equal(denied.status, 401)
  assert.equal(denied.headers['cache-control'], 'no-store')
  assert.equal(denied.body, 'unauthorized')
  assert.equal(guardCalls, 1)

  const deniedWrite = await call('PUT')
  assert.equal(deniedWrite.status, 401)
  assert.equal(guardCalls, 2)

  const allowed = await call('GET', { authorization: 'Bearer legacy-ok' })
  assert.equal(allowed.status, 200)
  assert.equal(JSON.parse(allowed.body).ok, true)
  assert.equal(guardCalls, 3)
})

test('HTTP API persists board and archive, supports legacy saves, and reports conflicts', async (t) => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-task-board-api-'))
  const previousHome = process.env.DSH_HOME
  process.env.DSH_HOME = home
  t.after(async () => {
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    await rm(home, { recursive: true, force: true })
  })

  let route = null
  apply({
    webServer: { register(value) { route = value; return () => {} } },
    effect(setup) { return setup() },
  })
  t.after(() => { route = null })

  async function call(method, path, body, headers = {}) {
    let payload = body
    const requestHeaders = { ...headers }
    if (body !== undefined && headers['content-type'] === undefined && headers['Content-Type'] === undefined) {
      requestHeaders['content-type'] = 'application/json'
    }
    if (payload !== undefined && typeof payload !== 'string') {
      payload = JSON.stringify(payload)
      requestHeaders['content-length'] = String(Buffer.byteLength(payload))
    }
    const res = makeResponse()
    await route.handler(makeRequest(method, path, payload, requestHeaders), res)
    const text = res.body === '' ? '' : res.body
    return { status: res.status, headers: res.headers, json: text ? JSON.parse(text) : null }
  }

  const initial = await call('GET', `${API}/board`)
  assert.equal(initial.status, 200)
  assert.equal(initial.headers['content-type'], 'application/json; charset=utf-8')
  assert.equal(initial.headers['cache-control'], 'no-store')
  assert.equal(initial.headers['x-content-type-options'], 'nosniff')
  assert.deepEqual(initial.json, { ok: true, revision: 0, updatedAt: null, board: emptyBoard(), archive: [] })

  const options = await call('OPTIONS', `${API}/board`)
  assert.equal(options.status, 204)
  assert.equal(options.headers.allow, 'GET, PUT, OPTIONS')
  assert.equal(options.json, null)
  assert.equal((await call('POST', `${API}/board`, {})).status, 405)
  assert.equal((await call('GET', `${API}/unknown`)).status, 404)
  assert.equal((await call('GET', `${API}/unknown`)).json.error.code, 'not_found')
  assert.equal((await call('PUT', `${API}/board`, '{}', { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await call('PUT', `${API}/board`, '{bad', { 'content-type': 'application/json' })).status, 400)
  assert.equal((await call('PUT', `${API}/board`, '[]')).json.error.code, 'invalid_request')
  assert.equal((await call('PUT', `${API}/board`, { board: { version: 2, columns: [] }, revision: 0 })).status, 400)
  assert.equal((await call('PUT', `${API}/board`, { board: emptyBoard() })).status, 400)

  const board = emptyBoard()
  board.columns[0].cards.push({
    id: 'first-task',
    title: '  Write the API test  ',
    notes: '  include conflicts  ',
    priority: 'high',
    startDate: '2026-12-20',
    dueDate: '2026-12-24',
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
    completedAt: null,
    owner: 'must-not-be-stored',
  })
  board.injected = true
  const archive = [{
    id: 'archived-task',
    title: '  Archived item  ',
    notes: '  searchable note  ',
    priority: 'medium',
    startDate: '2026-12-10',
    dueDate: '2026-12-12',
    createdAt: '2026-12-09T08:00:00.000Z',
    updatedAt: '2026-12-11T08:00:00.000Z',
    completedAt: '2026-12-11T09:00:00.000Z',
    archivedAt: '2026-12-12T10:00:00.000Z',
    extra: 'drop',
  }]
  const saved = await call('PUT', `${API}/board`, { board, archive, revision: 0 })
  assert.equal(saved.status, 200)
  assert.equal(saved.json.ok, true)
  assert.equal(saved.json.revision, 1)
  assert.equal(saved.json.board.columns[0].cards[0].title, 'Write the API test')
  assert.equal(saved.json.board.columns[0].cards[0].startDate, '2026-12-20')
  assert.equal(saved.json.board.columns[0].cards[0].dueDate, '2026-12-24')
  assert.equal(saved.json.board.columns[0].cards[0].completedAt, null)
  assert.equal('owner' in saved.json.board.columns[0].cards[0], false)
  assert.equal('injected' in saved.json.board, false)
  assert.equal(saved.json.archive.length, 1)
  assert.equal(saved.json.archive[0].title, 'Archived item')
  assert.equal(saved.json.archive[0].completedAt, '2026-12-11T09:00:00.000Z')
  assert.equal(saved.json.archive[0].archivedAt, '2026-12-12T10:00:00.000Z')
  assert.equal('extra' in saved.json.archive[0], false)

  const target = join(home, 'task-board', 'board.json')
  const disk = JSON.parse(await readFile(target, 'utf8'))
  assert.equal(disk.schema, 2)
  assert.equal(disk.revision, 1)
  assert.deepEqual(disk.board, saved.json.board)
  assert.deepEqual(disk.archive, saved.json.archive)

  const readBack = await call('GET', `${API}/board?ignored=1`)
  assert.equal(readBack.status, 200)
  assert.equal(readBack.json.revision, 1)
  assert.deepEqual(readBack.json.archive, saved.json.archive)
  assert.deepEqual(readBack.json.board, saved.json.board)

  // Rolling upgrade: an older browser sends only a board and must not erase the archive.
  const legacyBoard = saved.json.board
  legacyBoard.version = 1
  const legacySave = await call('PUT', `${API}/board`, { board: legacyBoard, revision: 1 })
  assert.equal(legacySave.status, 200)
  assert.equal(legacySave.json.revision, 2)
  assert.equal(legacySave.json.board.version, 2)
  assert.equal(legacySave.json.archive.length, 1)
  assert.equal(legacySave.json.archive[0].id, 'archived-task')

  const changed = emptyBoard()
  changed.columns[1].cards.push({ ...saved.json.board.columns[0].cards[0], id: 'second-task', title: 'Second task' })
  const newArchive = [{ ...saved.json.archive[0], id: 'archived-two', archivedAt: '2026-12-13T10:00:00.000Z' }]
  const stale = await call('PUT', `${API}/board`, { board: changed, archive: newArchive, revision: 1 })
  assert.equal(stale.status, 409)
  assert.equal(stale.json.ok, false)
  assert.equal(stale.json.error.code, 'conflict')
  assert.equal(stale.json.revision, 2)
  assert.equal(stale.json.board.columns[0].cards[0].id, 'first-task')
  assert.equal(stale.json.archive.length, 1)
  assert.equal(stale.json.archive[0].id, 'archived-task')
  assert.equal((await call('GET', `${API}/board`)).json.revision, 2)

  const fresh = await call('PUT', `${API}/board`, { board: changed, archive: newArchive, revision: stale.json.revision })
  assert.equal(fresh.status, 200)
  assert.equal(fresh.json.revision, 3)
  assert.equal(fresh.json.board.columns[1].cards[0].id, 'second-task')
  assert.equal(fresh.json.archive[0].id, 'archived-two')

  // Explicit empty archive removes archived entries.
  const emptied = await call('PUT', `${API}/board`, { board: fresh.json.board, archive: [], revision: 3 })
  assert.equal(emptied.status, 200)
  assert.deepEqual(emptied.json.archive, [])

  const duplicateAcross = await call('PUT', `${API}/board`, {
    board: fresh.json.board,
    archive: [{ ...saved.json.archive[0], id: 'second-task' }],
    revision: 4,
  })
  assert.equal(duplicateAcross.status, 400)
  assert.equal(duplicateAcross.json.error.code, 'invalid_board')
  assert.equal((await call('GET', `${API}/board`)).json.revision, 4)

  const invalidStored = await call('PUT', `${API}/board`, { board: { version: 2, columns: [] }, archive: [], revision: 4 })
  assert.equal(invalidStored.status, 400)
  assert.equal((await call('GET', `${API}/board`)).json.revision, 4)

  // Declared bodies above MAX_BODY_BYTES are rejected before they are buffered.
  const tooLarge = await call('PUT', `${API}/board`, '{}', {
    'content-type': 'application/json',
    'content-length': String(25 * 1024 * 1024),
  })
  assert.equal(tooLarge.status, 413)
  assert.equal(tooLarge.json.error.code, 'payload_too_large')
})
