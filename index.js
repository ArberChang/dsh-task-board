/**
 * Host half of the daily task board. It owns the durable JSON document under
 * the local DSH home and exposes a small authenticated HTTP API to the
 * browser half on the Host's own origin.
 */
import { homedir } from 'node:os'
import { join } from 'node:path'
import { BoardStoreError, BoardValidationError, createBoardStore } from './lib/board-store.js'

export const inject = ['webServer', 'connection']

const API_ROUTE = '/dsh-task-board/api'
// Large enough for the active board plus a large local archive, including JSON
// escaping of multi-byte text.
const MAX_BODY_BYTES = 24 * 1024 * 1024
const JSON_HEADERS = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
})

/**
 * @param {import('node:http').ServerResponse} res Response being written.
 * @param {number} status HTTP status.
 * @param {unknown} payload JSON-serializable response.
 * @param {Record<string, string>} [extraHeaders] Additional response headers.
 */
function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    ...JSON_HEADERS,
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  })
  res.end(body)
}

/**
 * @param {import('node:http').ServerResponse} res Response being written.
 * @param {number} status HTTP status.
 */
function sendEmpty(res, status) {
  if (res.writableEnded) return
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Allow: 'GET, PUT, OPTIONS',
  })
  res.end()
}

/**
 * Read a UTF-8 request body with a hard size ceiling.
 * @param {import('node:http').IncomingMessage} req Incoming request.
 * @returns {Promise<string | null>} Body text, or null when it exceeds the ceiling.
 */
async function readBody(req) {
  const declared = Number(req.headers['content-length'])
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    req.resume()
    return null
  }
  let size = 0
  let tooLarge = false
  const chunks = []
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += bytes.length
    if (size > MAX_BODY_BYTES) tooLarge = true
    if (!tooLarge) chunks.push(bytes)
  }
  if (tooLarge) return null
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * @param {import('node:http').IncomingMessage} req Incoming request.
 * @param {import('node:http').ServerResponse} res Response owned by this route.
 * @param {ReturnType<typeof createBoardStore>} store Durable store.
 */
async function handleRequest(req, res, store) {
  let pathname
  try {
    pathname = new URL(req.url ?? '/', 'http://task-board.invalid').pathname
  } catch {
    sendJson(res, 400, { ok: false, error: { code: 'bad_request', message: 'Malformed request URL.' } })
    return
  }
  if (pathname !== `${API_ROUTE}/board`) {
    sendJson(res, 404, { ok: false, error: { code: 'not_found', message: 'Unknown task board endpoint.' } })
    return
  }

  const method = req.method ?? 'GET'
  if (method === 'OPTIONS') {
    sendEmpty(res, 204)
    return
  }
  if (method === 'GET') {
    const snapshot = await store.snapshot()
    sendJson(res, 200, { ok: true, ...snapshot })
    return
  }
  if (method !== 'PUT') {
    sendJson(
      res,
      405,
      { ok: false, error: { code: 'method_not_allowed', message: 'Use GET or PUT.' } },
      { Allow: 'GET, PUT, OPTIONS' },
    )
    return
  }

  const contentType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    sendJson(res, 415, { ok: false, error: { code: 'unsupported_media_type', message: 'Send JSON.' } })
    return
  }
  const text = await readBody(req)
  if (text === null) {
    sendJson(res, 413, { ok: false, error: { code: 'payload_too_large', message: 'The board payload is too large.' } })
    return
  }
  let body
  try {
    body = JSON.parse(text)
  } catch {
    sendJson(res, 400, { ok: false, error: { code: 'invalid_json', message: 'The request body is not valid JSON.' } })
    return
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    sendJson(res, 400, { ok: false, error: { code: 'invalid_request', message: 'Provide board and revision fields.' } })
    return
  }

  const result = await store.save({ board: body.board, archive: body.archive }, body.revision)
  if (!result.ok) {
    sendJson(res, 409, {
      ok: false,
      error: { code: 'conflict', message: 'The board was changed by another window.' },
      revision: result.revision,
      updatedAt: result.updatedAt,
      board: result.board,
      archive: result.archive,
    })
    return
  }
  sendJson(res, 200, result)
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx Host plugin context.
 */
export function apply(ctx) {
  const home = process.env.DSH_HOME || join(homedir(), '.dsh')
  const store = createBoardStore({ file: join(home, 'task-board', 'board.json') })
  // DSH 0.2.3+ authenticates Web routes by default. Older runtimes (down to
  // 0.1.7-rc.2) predate that default and expose Connection's trust check
  // instead, so apply it here when present. Newer runtimes no longer have
  // requestRejection; their WebServer has already admitted the request.
  const legacyRequestRejection = (req) => {
    if (typeof ctx.connection?.requestRejection !== 'function') return undefined
    return ctx.connection.requestRejection({ headers: req.headers })
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_ROUTE,
    handler: async (req, res) => {
      try {
        const rejection = legacyRequestRejection(req)
        if (rejection !== undefined) {
          res.writeHead(rejection, {
            'Cache-Control': 'no-store',
            'Content-Type': 'text/plain; charset=utf-8',
          })
          res.end(rejection === 401 ? 'unauthorized' : 'forbidden')
          return
        }
        await handleRequest(req, res, store)
      } catch (error) {
        if (error instanceof BoardValidationError) {
          sendJson(res, 400, { ok: false, error: { code: error.code, message: error.message } })
          return
        }
        if (error instanceof BoardStoreError) {
          sendJson(res, 500, { ok: false, error: { code: error.code, message: error.message } })
          return
        }
        // A malformed client stream may reject while it is being read.
        console.error('[dsh-task-board] Request failed:', error)
        sendJson(res, 500, { ok: false, error: { code: 'internal_error', message: 'The task board request failed.' } })
      }
    },
  }), 'dsh-task-board: HTTP API')
}
