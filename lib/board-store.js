/**
 * Durable storage and validation for the task board and its archive.
 *
 * One local JSON document holds the active board (three ordered workflow
 * columns) and every archived task. Each successful save replaces the whole
 * document atomically and increments one revision. Old schema-1 documents are
 * upgraded in memory on read without modifying the file until the next save.
 */
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export const COLUMN_IDS = Object.freeze(['todo', 'doing', 'done'])
export const PRIORITIES = Object.freeze(['none', 'low', 'medium', 'high'])
export const BOARD_SCHEMA_VERSION = 2
export const DOCUMENT_SCHEMA_VERSION = 2
export const BOARD_LIMITS = Object.freeze({
  maxTasks: 500,
  maxArchive: 10000,
  title: 120,
  notes: 2000,
  id: 64,
})

const TASK_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/** A request supplied data that cannot be stored safely. */
export class BoardValidationError extends Error {
  /**
   * @param {string} message A concise, path-free explanation.
   */
  constructor(message) {
    super(message)
    this.name = 'BoardValidationError'
    this.code = 'invalid_board'
  }
}

/** The on-disk document could not be read as a board owned by this plugin. */
export class BoardStoreError extends Error {
  /**
   * @param {string} message A concise explanation without file contents.
   * @param {string} code Stable error code.
   */
  constructor(message, code = 'storage_error') {
    super(message)
    this.name = 'BoardStoreError'
    this.code = code
  }
}

/**
 * A new board with the three fixed daily-workflow lists and no invented tasks.
 * @returns {object} A fresh plain JSON board.
 */
export function emptyBoard() {
  return {
    version: BOARD_SCHEMA_VERSION,
    columns: COLUMN_IDS.map(id => ({ id, cards: [] })),
  }
}

/**
 * @param {unknown} value Candidate value.
 * @returns {value is Record<string, any>} Whether value is a non-array object.
 */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @param {unknown} value Candidate calendar date.
 * @returns {boolean} Whether value is a real YYYY-MM-DD calendar date.
 */
export function isCalendarDate(value) {
  if (typeof value !== 'string') return false
  const match = DATE_PATTERN.exec(value)
  if (match === null) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  // The task planner is deliberately bounded to a usable calendar window;
  // this also keeps the Gantt timeline inside practical browser limits.
  if (year < 1970 || year > 2100) return false
  const probe = new Date(Date.UTC(year, month - 1, day))
  return probe.getUTCFullYear() === year
    && probe.getUTCMonth() === month - 1
    && probe.getUTCDate() === day
}

/**
 * @param {unknown} value Candidate timestamp.
 * @returns {value is string} Whether value is an ISO timestamp this runtime reads.
 */
function isTimestamp(value) {
  return typeof value === 'string'
    && value.length > 0
    && value.length <= 40
    && Number.isFinite(Date.parse(value))
}

/**
 * Validate a card and return only its persisted fields. This is a whitelist:
 * unrecognized properties from the browser never reach disk.
 * @param {unknown} raw Candidate card.
 * @param {string} columnId Owning workflow list, or `done` for archived cards.
 * @param {Set<string>} seen Task ids already accepted across board and archive.
 * @param {string | null} fallbackCompletedAt Completion fallback for legacy done records.
 * @returns {object} Normalized card.
 */
function normalizeCard(raw, columnId, seen, fallbackCompletedAt = null) {
  if (!isRecord(raw)) throw new BoardValidationError(`A card in ${columnId} is not an object.`)
  if (typeof raw.id !== 'string' || !TASK_ID_PATTERN.test(raw.id)) {
    throw new BoardValidationError(`A card in ${columnId} has an invalid id.`)
  }
  if (seen.has(raw.id)) throw new BoardValidationError(`Duplicate task id: ${raw.id}.`)
  seen.add(raw.id)

  if (typeof raw.title !== 'string') throw new BoardValidationError('A task title must be text.')
  const title = raw.title.trim()
  if (title.length === 0) throw new BoardValidationError('A task title cannot be empty.')
  if (title.length > BOARD_LIMITS.title) {
    throw new BoardValidationError(`A task title cannot exceed ${BOARD_LIMITS.title} characters.`)
  }

  if (raw.notes !== undefined && raw.notes !== null && typeof raw.notes !== 'string') {
    throw new BoardValidationError('Task notes must be text.')
  }
  const notes = typeof raw.notes === 'string' ? raw.notes.trim() : ''
  if (notes.length > BOARD_LIMITS.notes) {
    throw new BoardValidationError(`Task notes cannot exceed ${BOARD_LIMITS.notes} characters.`)
  }

  const priority = raw.priority === undefined ? 'none' : raw.priority
  if (!PRIORITIES.includes(priority)) {
    throw new BoardValidationError('A task priority must be none, low, medium, or high.')
  }

  const startDate = raw.startDate === undefined || raw.startDate === null ? null : raw.startDate
  if (startDate !== null && !isCalendarDate(startDate)) {
    throw new BoardValidationError('A start date must be null or a real YYYY-MM-DD date.')
  }
  const dueDate = raw.dueDate === undefined || raw.dueDate === null ? null : raw.dueDate
  if (dueDate !== null && !isCalendarDate(dueDate)) {
    throw new BoardValidationError('A due date must be null or a real YYYY-MM-DD date.')
  }
  if (startDate !== null && dueDate !== null && startDate > dueDate) {
    throw new BoardValidationError('A task start date cannot be after its due date.')
  }

  if (!isTimestamp(raw.createdAt) || !isTimestamp(raw.updatedAt)) {
    throw new BoardValidationError('Task timestamps must be valid ISO date strings.')
  }

  let completedAt = raw.completedAt === undefined || raw.completedAt === null ? null : raw.completedAt
  if (completedAt !== null && !isTimestamp(completedAt)) {
    throw new BoardValidationError('A completion timestamp must be a valid ISO date string or null.')
  }
  if (columnId === 'done') {
    if (completedAt === null) {
      completedAt = isTimestamp(fallbackCompletedAt) ? fallbackCompletedAt : raw.updatedAt
    }
  } else {
    completedAt = null
  }

  return {
    id: raw.id,
    title,
    notes,
    priority,
    startDate,
    dueDate,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    completedAt,
  }
}

/**
 * Validate an untrusted board and return a normalized v2 copy. Version 1
 * boards (from earlier plugin builds or cached data) are upgraded in memory.
 * Columns are emitted in workflow order regardless of request order.
 * @param {unknown} input Candidate board.
 * @param {Set<string>} [seen] Shared id set used to reject archive collisions.
 * @returns {{version: 2, columns: {id: string, cards: object[]}[]}} Stored shape.
 * @throws {BoardValidationError} When the shape, ids, dates, or limits are invalid.
 */
export function normalizeBoard(input, seen = new Set()) {
  if (!isRecord(input)) throw new BoardValidationError('The board must be an object.')
  if (input.version !== 1 && input.version !== BOARD_SCHEMA_VERSION) {
    throw new BoardValidationError(`Unsupported board version; expected 1 or ${BOARD_SCHEMA_VERSION}.`)
  }
  if (!Array.isArray(input.columns) || input.columns.length !== COLUMN_IDS.length) {
    throw new BoardValidationError('The board must contain exactly the todo, doing, and done columns.')
  }

  /** @type {Map<string, unknown[]>} */
  const cardsByColumn = new Map()
  for (const rawColumn of input.columns) {
    if (!isRecord(rawColumn) || typeof rawColumn.id !== 'string' || !COLUMN_IDS.includes(rawColumn.id)) {
      throw new BoardValidationError('The board contains an unknown column.')
    }
    if (cardsByColumn.has(rawColumn.id)) {
      throw new BoardValidationError(`Duplicate column: ${rawColumn.id}.`)
    }
    if (!Array.isArray(rawColumn.cards)) {
      throw new BoardValidationError(`Column ${rawColumn.id} must contain a cards array.`)
    }
    cardsByColumn.set(rawColumn.id, rawColumn.cards)
  }
  if (cardsByColumn.size !== COLUMN_IDS.length) {
    throw new BoardValidationError('A required column is missing.')
  }

  let total = 0
  const columns = COLUMN_IDS.map((id) => {
    const cards = cardsByColumn.get(id).map((rawCard) => {
      total += 1
      if (total > BOARD_LIMITS.maxTasks) {
        throw new BoardValidationError(`A board cannot contain more than ${BOARD_LIMITS.maxTasks} tasks.`)
      }
      return normalizeCard(rawCard, id, seen)
    })
    return { id, cards }
  })
  return { version: BOARD_SCHEMA_VERSION, columns }
}

/**
 * Validate archived cards. Every record keeps its completion timestamp and
 * adds the time it entered the archive. Ids stay unique across active and
 * archived cards so restore and permanent deletion are unambiguous.
 * @param {unknown} input Candidate archive array.
 * @param {Set<string>} [seen] Active task ids already accepted.
 * @returns {object[]} Normalized archive entries.
 */
export function normalizeArchive(input, seen = new Set()) {
  if (!Array.isArray(input)) throw new BoardValidationError('The archive must be an array.')
  if (input.length > BOARD_LIMITS.maxArchive) {
    throw new BoardValidationError(`The archive cannot contain more than ${BOARD_LIMITS.maxArchive} tasks.`)
  }
  return input.map((raw) => {
    if (!isRecord(raw) || !isTimestamp(raw.archivedAt)) {
      throw new BoardValidationError('An archived task needs a valid archivedAt timestamp.')
    }
    const card = normalizeCard(raw, 'done', seen, raw.archivedAt)
    return { ...card, archivedAt: raw.archivedAt }
  })
}

/**
 * Normalize one complete document state `{ board, archive }`.
 * @param {{board: unknown, archive?: unknown}} input Candidate state.
 * @returns {{board: object, archive: object[]}} Normalized state.
 */
export function normalizeDocumentState(input) {
  if (!isRecord(input)) throw new BoardValidationError('The board state must be an object.')
  const board = normalizeBoard(input.board)
  const seen = new Set()
  for (const column of board.columns) for (const card of column.cards) seen.add(card.id)
  const archive = normalizeArchive(input.archive === undefined ? [] : input.archive, seen)
  return { board, archive }
}

/** @param {object} value JSON-serializable value. */
function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

/**
 * Create one serialized JSON-document store. No I/O happens until the first
 * read or write.
 * @param {{file: string, now?: () => Date, maxFileBytes?: number}} options Store options.
 * @returns {{
 *   snapshot: () => Promise<{revision: number, updatedAt: string|null, board: object, archive: object[]}>,
 *   save: (state: unknown, expectedRevision: unknown) => Promise<object>
 * }} Store handle.
 */
export function createBoardStore(options) {
  const { file, now = () => new Date(), maxFileBytes = 48 * 1024 * 1024 } = options ?? {}
  if (typeof file !== 'string' || file.length === 0) throw new TypeError('A board data file is required.')

  let state = null
  let inFlight = Promise.resolve()
  let tempSequence = 0

  /**
   * Run operations one at a time so revision checks and writes are atomic
   * within this Host process.
   * @template T
   * @param {() => Promise<T>} task Operation to serialize.
   * @returns {Promise<T>} Operation result.
   */
  function exclusive(task) {
    const result = inFlight.then(task, task)
    inFlight = result.then(() => undefined, () => undefined)
    return result
  }

  async function load() {
    if (state !== null) return state
    let text
    try {
      text = await readFile(file, 'utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') {
        state = { revision: 0, updatedAt: null, board: emptyBoard(), archive: [] }
        return state
      }
      throw new BoardStoreError('The task board data file could not be read.')
    }
    if (Buffer.byteLength(text, 'utf8') > maxFileBytes) {
      throw new BoardStoreError('The task board data file is unexpectedly large.', 'corrupt_store')
    }
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      throw new BoardStoreError('The task board data file is not valid JSON.', 'corrupt_store')
    }
    if (!isRecord(parsed)
      || (parsed.schema !== 1 && parsed.schema !== DOCUMENT_SCHEMA_VERSION)
      || !Number.isInteger(parsed.revision) || parsed.revision < 0) {
      throw new BoardStoreError('The task board data file has an unsupported format.', 'corrupt_store')
    }
    let normalized
    try {
      normalized = normalizeDocumentState({
        board: parsed.board,
        archive: parsed.schema === 1 ? [] : parsed.archive,
      })
    } catch {
      throw new BoardStoreError('The stored task board failed validation.', 'corrupt_store')
    }
    state = {
      revision: parsed.revision,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      board: normalized.board,
      archive: normalized.archive,
    }
    return state
  }

  /** @param {object} next Next complete document. */
  async function persist(next) {
    const directory = dirname(file)
    const temporary = `${file}.${process.pid}.${++tempSequence}.tmp`
    try {
      await mkdir(directory, { recursive: true, mode: 0o700 })
      await writeFile(temporary, `${JSON.stringify(next, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 })
      await rename(temporary, file)
    } catch (error) {
      try {
        await unlink(temporary)
      } catch {
        // The temporary file was never created or has already been renamed.
      }
      throw new BoardStoreError('The task board could not be saved to disk.')
    }
  }

  return {
    async snapshot() {
      return exclusive(async () => clone(await load()))
    },

    /**
     * Persist a complete board+archive state at one expected revision.
     * For rolling upgrades, a bare board (old client shape) or a state without
     * `archive` keeps the archive already stored on the Host.
     * @param {unknown} input Full state `{board, archive}`, or a bare board.
     * @param {unknown} expectedRevision Revision last seen by the caller.
     * @returns {Promise<object>} Saved state or a conflict carrying the durable state.
     */
    async save(input, expectedRevision) {
      if (!Number.isInteger(expectedRevision) || expectedRevision < 0) {
        throw new BoardValidationError('The revision must be a non-negative integer.')
      }
      const isEnvelope = isRecord(input) && ('board' in input || 'archive' in input)
      const boardInput = isEnvelope ? input.board : input
      const archiveInput = isEnvelope ? input.archive : undefined
      if (boardInput === undefined) throw new BoardValidationError('A board is required.')
      const normalizedBoard = normalizeBoard(boardInput)
      const activeIds = new Set()
      for (const column of normalizedBoard.columns) for (const card of column.cards) activeIds.add(card.id)
      const explicitArchive = archiveInput === undefined ? undefined : normalizeArchive(archiveInput, new Set(activeIds))

      return exclusive(async () => {
        const current = await load()
        if (current.revision !== expectedRevision) {
          return { ok: false, conflict: true, ...clone(current) }
        }
        // Preserve existing archives for old callers that only send a board.
        const archive = explicitArchive === undefined
          ? normalizeArchive(current.archive, new Set(activeIds))
          : explicitArchive
        const next = {
          schema: DOCUMENT_SCHEMA_VERSION,
          revision: current.revision + 1,
          updatedAt: now().toISOString(),
          board: normalizedBoard,
          archive,
        }
        await persist(next)
        state = {
          revision: next.revision,
          updatedAt: next.updatedAt,
          board: normalizedBoard,
          archive,
        }
        return {
          ok: true,
          revision: next.revision,
          updatedAt: next.updatedAt,
          board: clone(normalizedBoard),
          archive: clone(archive),
        }
      })
    },
  }
}
