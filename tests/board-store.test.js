import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  BOARD_LIMITS,
  BOARD_SCHEMA_VERSION,
  DOCUMENT_SCHEMA_VERSION,
  BoardStoreError,
  BoardValidationError,
  createBoardStore,
  emptyBoard,
  normalizeBoard,
  normalizeDocumentState,
} from '../lib/board-store.js'

const NOW = new Date('2026-12-24T09:00:00.000Z')

function task(id, overrides = {}) {
  return {
    id,
    title: `Task ${id}`,
    notes: '',
    priority: 'none',
    startDate: null,
    dueDate: null,
    createdAt: '2026-12-17T08:00:00.000Z',
    updatedAt: '2026-12-17T08:00:00.000Z',
    completedAt: null,
    ...overrides,
  }
}

function boardWith(columns = {}) {
  const board = emptyBoard()
  for (const column of board.columns) column.cards = columns[column.id] ?? []
  return board
}

function archivedTask(id, overrides = {}) {
  return {
    ...task(id, { completedAt: '2026-12-20T10:00:00.000Z', ...overrides }),
    archivedAt: '2026-12-21T11:00:00.000Z',
    ...overrides,
  }
}

async function makeStore(t) {
  const directory = await mkdtemp(join(tmpdir(), 'dsh-task-board-store-'))
  t.after(() => rm(directory, { recursive: true, force: true }))
  const file = join(directory, 'task-board', 'board.json')
  return { directory, file, create: () => createBoardStore({ file, now: () => NOW }) }
}

test('a new store exposes an empty v2 document with an empty archive without creating a file', async (t) => {
  const { directory, create } = await makeStore(t)
  const snapshot = await create().snapshot()
  assert.deepEqual(snapshot, { revision: 0, updatedAt: null, board: emptyBoard(), archive: [] })
  assert.equal(snapshot.board.version, 2)
  assert.deepEqual(snapshot.board.columns.map(column => column.id), ['todo', 'doing', 'done'])
  assert.deepEqual(await readdir(directory), [])
})

test('saving normalizes board and archive, persists atomically, and increments the revision', async (t) => {
  const { file, directory, create } = await makeStore(t)
  const store = create()
  const raw = boardWith({
    todo: [task('a', {
      title: '  Plan the day  ', notes: '  three priorities  ', priority: 'high',
      startDate: '2026-12-20', dueDate: '2026-12-24', extra: 'drop me',
    })],
    done: [task('b', { completedAt: '2026-12-19T07:00:00.000Z' })],
  })
  raw.columns.reverse()
  raw.extra = 'drop me too'
  const rawArchive = [
    archivedTask('old', {
      title: '  Archived report  ', notes: '  kept locally  ', priority: 'medium',
      startDate: '2026-12-01', dueDate: '2026-12-05', secret: 'drop',
    }),
    archivedTask('older', { completedAt: '2026-12-10T07:00:00.000Z', archivedAt: '2026-12-11T07:00:00.000Z' }),
  ]
  rawArchive[0].extra = 'drop'
  const saved = await store.save({ board: raw, archive: rawArchive }, 0)
  assert.equal(saved.ok, true)
  assert.equal(saved.revision, 1)
  assert.equal(saved.updatedAt, NOW.toISOString())
  assert.deepEqual(saved.board.columns.map(column => column.id), ['todo', 'doing', 'done'])
  assert.equal(saved.board.columns[0].cards[0].startDate, '2026-12-20')
  assert.equal(saved.board.columns[0].cards[0].dueDate, '2026-12-24')
  assert.equal(saved.board.columns[0].cards[0].completedAt, null)
  assert.equal(saved.board.columns[2].cards[0].completedAt, '2026-12-19T07:00:00.000Z')
  assert.equal('extra' in saved.board.columns[0].cards[0], false)
  assert.equal(saved.archive.length, 2)
  assert.equal(saved.archive[0].title, 'Archived report')
  assert.equal(saved.archive[0].completedAt, '2026-12-20T10:00:00.000Z')
  assert.equal(saved.archive[0].archivedAt, '2026-12-21T11:00:00.000Z')
  assert.equal('extra' in saved.archive[0], false)

  const onDisk = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(onDisk.schema, DOCUMENT_SCHEMA_VERSION)
  assert.equal(onDisk.revision, 1)
  assert.deepEqual(onDisk.board, saved.board)
  assert.deepEqual(onDisk.archive, saved.archive)
  assert.deepEqual((await readdir(directory)).sort(), ['task-board'])
  assert.deepEqual(await readdir(join(directory, 'task-board')), ['board.json'])

  const reopened = await create().snapshot()
  assert.deepEqual(reopened, { revision: 1, updatedAt: NOW.toISOString(), board: saved.board, archive: saved.archive })
})

test('a legacy schema-1 board migrates in memory and is written as schema 2 only on the next save', async (t) => {
  const { file, create } = await makeStore(t)
  const v1 = {
    schema: 1,
    revision: 3,
    updatedAt: '2026-12-18T08:00:00.000Z',
    board: {
      version: 1,
      columns: [
        { id: 'todo', cards: [{ id: 'legacy', title: 'Legacy task', notes: 'keep', priority: 'low', dueDate: '2026-12-30', createdAt: '2026-12-15T08:00:00Z', updatedAt: '2026-12-16T08:00:00Z' }] },
        { id: 'doing', cards: [] },
        { id: 'done', cards: [{ id: 'legacy-done', title: 'Finished earlier', notes: '', priority: 'none', dueDate: null, createdAt: '2026-12-14T08:00:00Z', updatedAt: '2026-12-17T08:00:00Z' }] },
      ],
    },
  }
  const fs = await import('node:fs/promises')
  await fs.mkdir(join(file, '..'), { recursive: true })
  await writeFile(file, JSON.stringify(v1), 'utf8')
  const store = create()
  const snapshot = await store.snapshot()
  assert.equal(snapshot.revision, 3)
  assert.equal(snapshot.archive.length, 0)
  assert.equal(snapshot.board.version, BOARD_SCHEMA_VERSION)
  const todo = snapshot.board.columns[0].cards[0]
  assert.equal(todo.title, 'Legacy task')
  assert.equal(todo.startDate, null)
  assert.equal(todo.completedAt, null)
  assert.equal(snapshot.board.columns[2].cards[0].completedAt, '2026-12-17T08:00:00Z')
  assert.equal(JSON.parse(await readFile(file, 'utf8')).schema, 1)

  const saved = await store.save(snapshot, 3)
  assert.equal(saved.ok, true)
  assert.equal(saved.revision, 4)
  const onDisk = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(onDisk.schema, 2)
  assert.equal(onDisk.archive.length, 0)
  assert.equal(onDisk.board.columns[0].cards[0].title, 'Legacy task')
  assert.equal(onDisk.board.columns[2].cards[0].completedAt, '2026-12-17T08:00:00Z')
})

test('bare boards from older clients keep the stored archive; explicit archive arrays replace it', async (t) => {
  const { create } = await makeStore(t)
  const store = create()
  const withArchive = await store.save({
    board: boardWith({ todo: [task('a')] }),
    archive: [archivedTask('saved')],
  }, 0)
  assert.equal(withArchive.archive.length, 1)

  const bare = boardWith({ todo: [task('a'), task('b')] })
  bare.version = 1
  const bareSaved = await store.save(bare, 1)
  assert.equal(bareSaved.ok, true)
  assert.equal(bareSaved.archive.length, 1)
  assert.equal(bareSaved.archive[0].id, 'saved')
  assert.equal(bareSaved.board.version, 2)
  assert.equal(bareSaved.board.columns[0].cards.length, 2)

  const envelopeWithoutArchive = await store.save({ board: boardWith({ todo: [task('only')] }) }, 2)
  assert.equal(envelopeWithoutArchive.archive.length, 1)

  const cleared = await store.save({ board: envelopeWithoutArchive.board, archive: [] }, 3)
  assert.deepEqual(cleared.archive, [])
  assert.equal((await store.snapshot()).archive.length, 0)
})

test('rejects invalid task, date, archive and limit values without mutating durable state', async (t) => {
  const { create } = await makeStore(t)
  const store = create()
  await store.save({ board: boardWith({ todo: [task('a')] }), archive: [archivedTask('archived-a')] }, 0)

  const invalidBoards = [
    null,
    [],
    { version: 3, columns: emptyBoard().columns },
    { version: 2, columns: [] },
    { version: 2, columns: [{ id: 'todo', cards: [] }, { id: 'doing', cards: [] }] },
    { version: 2, columns: [{ id: 'todo', cards: [] }, { id: 'doing', cards: [] }, { id: 'later', cards: [] }] },
    { version: 2, columns: [{ id: 'todo', cards: [] }, { id: 'todo', cards: [] }, { id: 'done', cards: [] }] },
    boardWith({ todo: [task('a'), task('a', { title: 'Duplicate' })] }),
    boardWith({ todo: [task('../escape')] }),
    boardWith({ todo: [task('a', { title: '   ' })] }),
    boardWith({ todo: [task('a', { title: 'x'.repeat(BOARD_LIMITS.title + 1) })] }),
    boardWith({ todo: [task('a', { notes: 42 })] }),
    boardWith({ todo: [task('a', { notes: 'x'.repeat(BOARD_LIMITS.notes + 1) })] }),
    boardWith({ todo: [task('a', { priority: 'urgent' })] }),
    boardWith({ todo: [task('a', { startDate: '2026-12-25', dueDate: '2026-12-24' })] }),
    boardWith({ todo: [task('a', { startDate: '2026-02-30' })] }),
    boardWith({ todo: [task('a', { dueDate: '17/12/2026' })] }),
    boardWith({ todo: [task('a', { completedAt: 'not a date' })] }),
    boardWith({ todo: [task('a', { createdAt: 'not a date' })] }),
    boardWith({ todo: [task('a', { updatedAt: '' })] }),
    boardWith({ todo: Array.from({ length: BOARD_LIMITS.maxTasks + 1 }, (_, index) => task(`t${index}`)) }),
  ]
  for (const candidate of invalidBoards) {
    await assert.rejects(() => store.save({ board: candidate, archive: [] }, 1), BoardValidationError)
  }

  const goodBoard = boardWith({ todo: [task('a')] })
  const invalidArchives = [
    null,
    'not-an-array',
    [{ ...archivedTask('missing-time'), archivedAt: 'nope' }],
    [{ ...archivedTask('missing-archived'), archivedAt: undefined }],
    [archivedTask('missing-title', { title: '' })],
    [archivedTask('bad-date', { dueDate: '2026-13-01' })],
    [archivedTask('a')],
    new Array(BOARD_LIMITS.maxArchive + 1),
  ]
  for (const archive of invalidArchives) {
    await assert.rejects(() => store.save({ board: goodBoard, archive }, 1), BoardValidationError)
  }
  await assert.rejects(() => store.save({ board: goodBoard, archive: [] }, -1), BoardValidationError)
  await assert.rejects(() => store.save({ board: goodBoard, archive: [] }, '1'), BoardValidationError)
  await assert.rejects(() => store.save({ archive: [] }, 1), BoardValidationError)

  const snapshot = await store.snapshot()
  assert.equal(snapshot.revision, 1)
  assert.equal(snapshot.board.columns[0].cards.length, 1)
  assert.equal(snapshot.archive.length, 1)
})

test('completed cards keep a completion time and archived entries require both timestamps', () => {
  const raw = normalizeDocumentState({
    board: boardWith({
      todo: [task('t', { completedAt: '2026-12-20T00:00:00Z' })],
      done: [task('d', { updatedAt: '2026-12-19T00:00:00Z' })],
    }),
    archive: [archivedTask('a', { completedAt: '2026-12-15T00:00:00Z' })],
  })
  assert.equal(raw.board.columns[0].cards[0].completedAt, null, 'non-done columns clear completedAt')
  assert.equal(raw.board.columns[2].cards[0].completedAt, '2026-12-19T00:00:00Z', 'legacy done cards fall back to updatedAt')
  assert.equal(raw.archive[0].completedAt, '2026-12-15T00:00:00Z')
  assert.equal(raw.archive[0].archivedAt, '2026-12-21T11:00:00.000Z')
  const missingCompletion = normalizeDocumentState({
    board: emptyBoard(),
    archive: [{ ...task('x'), completedAt: null, archivedAt: '2026-12-22T00:00:00Z' }],
  })
  assert.equal(missingCompletion.archive[0].completedAt, '2026-12-22T00:00:00Z')
  assert.equal(normalizeDocumentState({ board: emptyBoard() }).archive.length, 0)
})

test('stale revisions return a conflict carrying the durable board and archive', async (t) => {
  const { create } = await makeStore(t)
  const store = create()
  const first = await store.save({ board: boardWith({ todo: [task('a')] }), archive: [archivedTask('saved')] }, 0)
  assert.equal(first.revision, 1)
  const conflict = await store.save({ board: boardWith({ todo: [task('different')] }), archive: [] }, 0)
  assert.equal(conflict.ok, false)
  assert.equal(conflict.conflict, true)
  assert.equal(conflict.revision, 1)
  assert.equal(conflict.board.columns[0].cards[0].id, 'a')
  assert.equal(conflict.archive[0].id, 'saved')
  const next = await store.save({ board: conflict.board, archive: conflict.archive }, conflict.revision)
  assert.equal(next.ok, true)
  assert.equal(next.revision, 2)
  assert.equal(next.archive[0].id, 'saved')
})

test('concurrent saves at one revision commit exactly one winner', async (t) => {
  const { create } = await makeStore(t)
  const store = create()
  const results = await Promise.all(Array.from({ length: 8 }, (_, index) => store.save({
    board: boardWith({ todo: [task(`w${index}`)] }),
    archive: [archivedTask(`a${index}`)],
  }, 0)))
  assert.equal(results.filter(result => result.ok).length, 1)
  assert.equal(results.filter(result => result.conflict === true).length, 7)
  const snapshot = await store.snapshot()
  assert.equal(snapshot.revision, 1)
  assert.equal(snapshot.board.columns[0].cards.length, 1)
  assert.equal(snapshot.archive.length, 1)
})

test('a corrupt data file is reported and never silently overwritten', async (t) => {
  const { file, directory, create } = await makeStore(t)
  const store = create()
  await store.save({ board: boardWith({ todo: [task('precious')] }), archive: [archivedTask('archived')] }, 0)
  const original = await readFile(file, 'utf8')
  await writeFile(file, '{"schema":2,"revision":', 'utf8')
  await assert.rejects(() => create().snapshot(), error => error instanceof BoardStoreError && error.code === 'corrupt_store')
  await assert.rejects(
    () => create().save({ board: boardWith(), archive: [] }, 1),
    error => error instanceof BoardStoreError && error.code === 'corrupt_store',
  )
  assert.equal(await readFile(file, 'utf8'), '{"schema":2,"revision":')

  await writeFile(file, original, 'utf8')
  assert.equal((await create().snapshot()).revision, 1)
  assert.equal((await create().snapshot()).archive.length, 1)

  await writeFile(file, JSON.stringify({ schema: 2, revision: 1, board: emptyBoard(), archive: 'bad' }), 'utf8')
  await assert.rejects(() => create().snapshot(), error => error instanceof BoardStoreError && error.code === 'corrupt_store')

  await writeFile(file, JSON.stringify({ schema: 99, revision: 1, board: emptyBoard(), archive: [] }), 'utf8')
  await assert.rejects(() => create().snapshot(), error => error instanceof BoardStoreError && error.code === 'corrupt_store')
  assert.deepEqual((await readdir(directory)).sort(), ['task-board'])
})

test('normalization returns fresh whitelisted copies and upgrades version 1 boards', () => {
  const raw = boardWith({ todo: [task('a')] })
  const normalized = normalizeDocumentState({ board: raw, archive: [archivedTask('b')] })
  assert.deepEqual(normalized.board, raw)
  assert.notEqual(normalized.board, raw)
  normalized.board.columns[0].cards[0].title = 'Changed'
  normalized.archive[0].title = 'Changed'
  assert.equal(raw.columns[0].cards[0].title, 'Task a')
  assert.equal(task('b').title, 'Task b')
  const legacy = normalizeBoard({ version: 1, columns: raw.columns })
  assert.equal(legacy.version, 2)
  assert.deepEqual(legacy.columns[0].cards[0], task('a'))
})
