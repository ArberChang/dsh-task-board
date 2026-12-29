import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { BOARD_LIMITS, emptyBoard, normalizeDocumentState } from '../lib/board-store.js'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const packageName = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name
const exposed = [
  'DICTIONARY', 'COLUMN_META', 'LIMITS', 'VIEW_IDS', 'emptyBoard', 'sanitizeBoard', 'sanitizeArchive', 'sanitizeState',
  'createTask', 'updateTask', 'moveTask', 'toggleTaskCompletion', 'removeTask', 'archiveTasks', 'restoreArchived',
  'removeArchived', 'sortArchive', 'searchArchive', 'completionTime', 'filterBoard', 'boardStats', 'findTask',
  'countCards', 'formatDateKey', 'addDays', 'daysBetween', 'ganttDayWidth', 'buildGanttModel', 'buildGanttMonths',
  'formatCompletedAt', 'normalizeLocaleTag', 'readLocalCache', 'writeLocalCache', 'tryWriteLocalCache',
  'readStoredView', 'writeStoredView', 'resolveLoadedState', 'resolveReconnectState', 'stateEquals',
]
const instrumented = source.replace(
  'return {\n      inject:',
  `return {\n      __test: { ${exposed.join(', ')} },\n      inject:`,
)
assert.notEqual(instrumented, source, 'test instrumentation should locate the module return')

let captured = null
const previousWindow = globalThis.window
globalThis.window = { __ModuleLoader__: { load(definition) { captured = definition } } }
try {
  vm.runInThisContext(instrumented, { filename: 'dsh-task-board/client.js' })
} finally {
  if (previousWindow === undefined) delete globalThis.window
  else globalThis.window = previousWindow
}
assert.equal(packageName, '@chang904105072/dsh-task-board')
assert.equal(captured.id, packageName, 'the client module id must match the package name used by the DSH client graph')
const reactStub = { createElement: () => ({}), useState() {}, useEffect() {}, useMemo() {}, useRef() {} }
const client = captured.factory(name => {
  if (name === 'react') return reactStub
  throw new Error(`Unexpected client dependency: ${name}`)
})
const m = client.__test
assert.deepEqual(Array.from(client.inject), ['slots', 'locale'])
assert.equal(typeof client.apply, 'function')

const NOW = '2026-12-24T09:00:00.000Z'
const TIME = '2026-12-17T08:00:00.000Z'

function task(id, overrides = {}) {
  return {
    id,
    title: `Task ${id}`,
    notes: '',
    priority: 'none',
    startDate: null,
    dueDate: null,
    createdAt: TIME,
    updatedAt: TIME,
    completedAt: null,
    ...overrides,
  }
}

function boardWith(columns = {}) {
  const board = emptyBoard()
  for (const column of board.columns) column.cards = columns[column.id] ?? []
  return board
}

function archived(id, overrides = {}) {
  return {
    ...task(id, { completedAt: '2026-12-20T10:00:00.000Z', ...overrides }),
    archivedAt: '2026-12-21T11:00:00.000Z',
    ...overrides,
  }
}

function idsOf(board, columnId) {
  return board.columns.find(column => column.id === columnId).cards.map(card => card.id)
}

export function withStorage(t, initial = {}) {
  const previous = globalThis.localStorage
  const store = new Map(Object.entries(initial))
  globalThis.localStorage = {
    getItem(key) { return store.has(key) ? store.get(key) : null },
    setItem(key, value) { store.set(key, String(value)) },
  }
  t.after(() => {
    if (previous === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previous
  })
  return store
}

test('both dictionaries are complete, unique, translated, and interpolation-safe', () => {
  const zh = m.DICTIONARY.zh
  const en = m.DICTIONARY.en
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
  assert.ok(Object.keys(zh).length >= 140)
  const zhSection = source.split('      zh: {')[1].split('      en: {')[0]
  const enSection = source.split('      en: {')[1].split("    // -----------------------------------------------------------------------\n    // Board model.")[0]
  for (const [name, section] of [['zh', zhSection], ['en', enSection]]) {
    const keys = [...section.matchAll(/^ {8}([A-Za-z0-9_]+):/gm)].map(match => match[1])
    assert.equal(keys.length, Object.keys(zh).length, `${name} dictionary extraction`)
    assert.equal(new Set(keys).size, keys.length, `${name} has duplicate literal keys`)
  }
  for (const [key, value] of Object.entries(en)) {
    assert.ok(typeof value === 'string' && value.length > 0, `empty English value for ${key}`)
    assert.ok(typeof zh[key] === 'string' && zh[key].length > 0, `empty Chinese value for ${key}`)
    const expected = [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    const actual = [...zh[key].matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort()
    assert.deepEqual(actual, expected, `placeholder mismatch in ${key}`)
  }
  for (const meta of Object.values(m.COLUMN_META)) {
    assert.ok(zh[meta.titleKey] && en[meta.titleKey])
    assert.ok(zh[meta.emptyKey] && en[meta.emptyKey])
  }
  for (const priority of ['None', 'Low', 'Medium', 'High']) assert.ok(zh[`editor${priority}`] && en[`editor${priority}`])
  for (const column of ['todo', 'doing', 'done']) assert.ok(zh[`column_${column}`] && en[`column_${column}`])

  const literalKeys = new Set()
  for (const match of source.matchAll(/\bt\(\s*'([^']+)'/g)) literalKeys.add(match[1])
  for (const match of source.matchAll(/\bt\(\s*(?:isEdit|isClear|done|dragEnabled|searching|item\.id) \? '([^']+)' : '([^']+)'/g)) {
    literalKeys.add(match[1])
    literalKeys.add(match[2])
  }
  for (const key of literalKeys) assert.ok(key in en && key in zh, `referenced translation key missing: ${key}`)
  for (const key of ['ganttNoneScheduled', 'ganttBarAria', 'ganttBarAriaMilestone', 'archiveSortAria', 'overdueLabel', 'confirmArchiveDeleteMessage']) {
    assert.ok(key in en && key in zh, `new feature key missing: ${key}`)
  }
})

test('apply registers matching main and sidebar entries plus both locale dictionaries', () => {
  const registrations = []
  const dictionaries = {}
  const disposers = []
  const translate = (key) => `translated:${key}`
  const ctx = {
    effect(setup) {
      const dispose = setup()
      disposers.push(dispose)
      return dispose
    },
    locale: {
      register(namespace, dicts) {
        dictionaries[namespace] = dicts
        return () => { delete dictionaries[namespace] }
      },
      bind(namespace) {
        assert.equal(namespace, 'dshTaskBoard')
        return translate
      },
      getSnapshot() {
        return { active: 'zh', revision: 1 }
      },
    },
    slots: {
      inject(name, callback) {
        registrations.push({ name, registration: callback() })
        return () => {}
      },
      register(options, component) {
        return { options, component }
      },
    },
  }
  client.apply(ctx)
  assert.equal(dictionaries.dshTaskBoard.zh, m.DICTIONARY.zh)
  assert.equal(dictionaries.dshTaskBoard.en, m.DICTIONARY.en)
  assert.equal(registrations.length, 2)
  const main = registrations.find(entry => entry.name === 'main')
  const sidebar = registrations.find(entry => entry.name === 'sidebar.panellist')
  assert.ok(main && sidebar)
  assert.equal(main.registration.options.name, 'main')
  assert.equal(main.registration.options.key, 'dsh-task-board')
  assert.equal(main.registration.options.locale, 'dshTaskBoard')
  assert.equal(typeof main.registration.component, 'function')
  const injected = main.registration.options.inject()
  assert.equal(injected.translate, translate)
  assert.equal(injected.getLocaleTag(), 'zh')
  assert.equal(sidebar.registration.options.id, main.registration.options.key)
  assert.equal(sidebar.registration.options.order, 20)
  assert.equal(sidebar.registration.options.label(), 'translated:sidebarLabel')
  assert.equal(typeof sidebar.registration.component, 'function')
  disposers.forEach(dispose => dispose())
  assert.equal(dictionaries.dshTaskBoard, undefined)
})

test('page styling uses only live theme tokens, has visible buttons, and styles new views', () => {
  const css = source.split('    const CSS = `')[1].split('`\n\n    return {')[0]
  const allowed = new Set([
    '--dsw-alias-bg-base', '--dsw-alias-bg-layer-1', '--dsw-alias-bg-layer-2', '--dsw-alias-bg-overlay',
    '--dsw-alias-border-l1', '--dsw-alias-border-l2', '--dsw-alias-brand-primary',
    '--dsw-alias-label-primary', '--dsw-alias-label-secondary', '--dsw-alias-label-primary-foreground',
    '--dsw-alias-state-error-primary', '--dsw-alias-state-idle-primary', '--dsw-alias-state-success-primary',
    '--dsw-alias-state-warn-primary', '--dsw-alias-state-business-primary',
    '--dsw-alias-button-info-fill', '--dsw-alias-interactive-bg-hover', '--dsw-alias-interactive-bg-active',
    '--dsw-specific-sidebar-fill',
  ])
  const hostLayout = new Set(['--dsh-frame-top-clearance', '--dsh-frame-overlay-top', '--tb-accent', '--tb-day-width'])
  const used = new Set([...css.matchAll(/var\((--[a-zA-Z0-9-]+)/g)].map(match => match[1]))
  for (const variable of used) assert.ok(allowed.has(variable) || hostLayout.has(variable), `unexpected CSS variable ${variable}`)
  assert.equal(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), false, 'literal color found in plugin styles')
  assert.equal(css.includes('</style'), false)
  assert.equal(/\.tb-page\s+button\s*,/.test(css), false)
  assert.ok(css.includes('.tb-page :where(button, input, textarea, select) { font: inherit; color: inherit; }'))

  const rule = (selector) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const match = new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(css)
    assert.ok(match, `missing CSS rule ${selector}`)
    return match[1]
  }
  const primaryBody = rule('.tb-btnPrimary')
  assert.match(primaryBody, /color:\s*var\(--dsw-alias-label-primary-foreground\);/)
  assert.match(primaryBody, /background:\s*color-mix\(in srgb, var\(--dsw-alias-button-info-fill\) 88%, var\(--dsw-alias-label-primary\)\);/)
  assert.match(rule('.tb-btnDanger'), /color:\s*var\(--dsw-alias-label-primary\);/)
  assert.match(rule('.tb-btnSecondary'), /color:\s*var\(--dsw-alias-label-primary\);/)
  assert.match(rule('.tb-save-error'), /color:\s*var\(--dsw-alias-label-primary\);/)
  assert.match(rule('.tb-iconBtn'), /color:\s*var\(--dsw-alias-label-secondary\);/)
  assert.match(rule('.tb-quickBtn'), /color:\s*var\(--dsw-alias-label-secondary\);/)
  assert.match(rule('.tb-card'), /cursor:\s*grab;/)
  assert.doesNotMatch(rule('.tb-cardBody'), /cursor:/)
  assert.match(rule('.tb-page .tb-card:focus'), /outline:\s*2px solid var\(--dsw-alias-state-business-primary\);/)
  assert.match(rule('.tb-page .tb-card:focus'), /background:\s*color-mix\(in srgb, var\(--dsw-alias-button-info-fill\) 8%, var\(--dsw-alias-bg-layer-1\)\);/)
  assert.match(rule('.tb-page .tb-card:focus'), /box-shadow:/)
  assert.match(rule('.tb-ganttLabel'), /color:\s*var\(--dsw-alias-label-primary\);/)
  assert.match(rule('.tb-archiveTitle'), /color:\s*var\(--dsw-alias-label-primary\);/)
  assert.match(rule('.tb-viewTabActive'), /color:\s*var\(--dsw-alias-label-primary\);/)
  for (const selector of ['.tb-viewTabs', '.tb-viewTabActive', '.tb-ganttScroll', '.tb-ganttBar-todo', '.tb-ganttBar-doing',
    '.tb-ganttBar-done', '.tb-ganttTodayLine', '.tb-archiveItem', '.tb-archiveSortBtn']) {
    rule(selector)
  }
  assert.equal(m.COLUMN_META.todo.accent, 'var(--dsw-alias-button-info-fill)')
  assert.equal(m.VIEW_IDS.join(','), 'board,gantt,archive')
})

test('whole card is the drag surface while buttons keep click-only behavior', () => {
  const taskCardSource = source.split('function TaskCard(')[1].split('function ModalShell(')[0]
  assert.equal((taskCardSource.match(/draggable:/g) || []).length, 1, 'draggable is declared once, on the card root')
  assert.equal((taskCardSource.match(/onDragStart:/g) || []).length, 1, 'dragstart is handled once, on the card root')
  assert.match(taskCardSource, /onClick: \(event\) => \{[\s\S]*event\.currentTarget\.focus\(\)/)
  const dragStartSource = source.split('function handleDragStart(')[1].split('function handleColumnDragOver(')[0]
  assert.match(dragStartSource, /origin\.closest\('button'\)/)
  assert.match(dragStartSource, /event\.preventDefault\(\)/)
})

test('emptyBoard returns independent fresh v2 boards', () => {
  const first = m.emptyBoard()
  const second = m.emptyBoard()
  assert.deepEqual(first, { version: 2, columns: [{ id: 'todo', cards: [] }, { id: 'doing', cards: [] }, { id: 'done', cards: [] }] })
  assert.notEqual(first, second)
  first.columns[0].cards.push(task('a'))
  assert.equal(second.columns[0].cards.length, 0)
})

test('createTask validates dates, completion time, and the active task cap', () => {
  const before = m.emptyBoard()
  const snapshot = JSON.stringify(before)
  const created = m.createTask(before, 'doing', {
    title: '  Write update  ', notes: '  include metrics  ', priority: 'high', startDate: '2026-12-20', dueDate: '2026-12-24',
  }, NOW)
  assert.equal(JSON.stringify(before), snapshot)
  assert.equal(created.board.columns[1].cards.length, 1)
  assert.match(created.task.id, /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/)
  assert.equal(created.task.title, 'Write update')
  assert.equal(created.task.notes, 'include metrics')
  assert.equal(created.task.priority, 'high')
  assert.equal(created.task.startDate, '2026-12-20')
  assert.equal(created.task.dueDate, '2026-12-24')
  assert.equal(created.task.createdAt, NOW)
  assert.equal(created.task.updatedAt, NOW)
  assert.equal(created.task.completedAt, null)
  const done = m.createTask(before, 'done', { title: 'Already done' }, NOW)
  assert.equal(done.task.completedAt, NOW)
  const fallback = m.createTask(before, 'todo', { title: 'Daily review', priority: 'unexpected', startDate: 'bad', dueDate: 'not-a-date', notes: null }, NOW)
  assert.equal(fallback.task.priority, 'none')
  assert.equal(fallback.task.startDate, null)
  assert.equal(fallback.task.dueDate, null)
  assert.equal(fallback.task.notes, '')
  assert.throws(() => m.createTask(before, 'todo', { title: 'Backwards', startDate: '2026-12-25', dueDate: '2026-12-24' }, NOW), /date range/)
  assert.throws(() => m.createTask(before, 'later', { title: 'x' }, NOW))
  assert.throws(() => m.createTask(before, 'todo', { title: '   ' }, NOW))
  const full = boardWith({ todo: Array.from({ length: BOARD_LIMITS.maxTasks }, (_, index) => task(`full-${index}`)) })
  assert.throws(() => m.createTask(full, 'todo', { title: 'One too many' }, NOW), /Too many tasks/)
})

test('updateTask preserves position, updates Gantt dates, and tracks completion time across lists', () => {
  const board = boardWith({ todo: [task('a'), task('b')], doing: [task('c')], done: [task('d', { completedAt: '2026-12-20T08:00:00.000Z' })] })
  const edited = m.updateTask(board, 'a', {
    title: '  Updated a  ', notes: ' detail ', priority: 'low', startDate: '2026-12-20', dueDate: '2026-12-24',
  }, 'todo', NOW)
  assert.deepEqual(idsOf(edited, 'todo'), ['a', 'b'])
  const a = edited.columns[0].cards[0]
  assert.equal(a.title, 'Updated a')
  assert.equal(a.startDate, '2026-12-20')
  assert.equal(a.dueDate, '2026-12-24')
  assert.equal(a.completedAt, null)
  assert.equal(a.createdAt, TIME)
  assert.equal(a.updatedAt, NOW)

  const completing = m.updateTask(board, 'a', { title: 'Moved a', notes: '', priority: 'none', startDate: null, dueDate: null }, 'done', NOW)
  assert.deepEqual(idsOf(completing, 'todo'), ['b'])
  assert.deepEqual(idsOf(completing, 'done'), ['d', 'a'])
  assert.equal(completing.columns[2].cards[1].completedAt, NOW)
  const editDone = m.updateTask(completing, 'd', { title: 'Finished d', notes: '', priority: 'none', startDate: null, dueDate: '2026-12-20' }, 'done', '2026-12-25T00:00:00.000Z')
  assert.deepEqual(idsOf(editDone, 'done'), ['d', 'a'], 'editing in place keeps position')
  assert.equal(editDone.columns[2].cards[0].completedAt, '2026-12-20T08:00:00.000Z', 'editing a done card keeps its original completion time')
  const reopening = m.updateTask(completing, 'd', { title: 'Reopened d', notes: '', priority: 'none', startDate: null, dueDate: null }, 'doing', NOW)
  assert.equal(reopening.columns[1].cards[0].completedAt, null)
  assert.deepEqual(idsOf(reopening, 'doing'), ['c', 'd'])
  assert.equal(m.updateTask(board, 'missing', { title: 'x' }, 'todo', NOW), board)
  assert.throws(() => m.updateTask(board, 'a', { title: 'x', startDate: '2026-12-25', dueDate: '2026-12-24' }, 'todo', NOW), /date range/)
  assert.throws(() => m.updateTask(board, 'a', { title: '' }, 'todo', NOW))
})

test('moveTask reorders within a list, moves across lists, and maintains completedAt', () => {
  const board = boardWith({
    todo: [task('a'), task('b'), task('c')],
    doing: [task('d')],
    done: [task('e', { completedAt: '2026-12-16T08:00:00.000Z' })],
  })
  assert.equal(m.moveTask(board, 'b', 'todo', 1, NOW), board)
  assert.deepEqual(idsOf(m.moveTask(board, 'a', 'todo', 2, NOW), 'todo'), ['b', 'c', 'a'])
  assert.deepEqual(idsOf(m.moveTask(board, 'c', 'todo', 0, NOW), 'todo'), ['c', 'a', 'b'])
  assert.deepEqual(idsOf(m.moveTask(board, 'a', 'todo', 99, NOW), 'todo'), ['b', 'c', 'a'])
  assert.deepEqual(idsOf(m.moveTask(board, 'c', 'todo', -5, NOW), 'todo'), ['c', 'a', 'b'])
  const reordered = m.moveTask(board, 'a', 'todo', 2, NOW)
  assert.equal(m.findTask(reordered, 'a').task.updatedAt, NOW)
  assert.equal(m.findTask(reordered, 'b').task.updatedAt, TIME)

  const intoDone = m.moveTask(board, 'a', 'done', 0, NOW)
  assert.deepEqual(idsOf(intoDone, 'done'), ['a', 'e'])
  assert.equal(m.findTask(intoDone, 'a').task.completedAt, NOW)
  assert.equal(m.findTask(intoDone, 'e').task.completedAt, '2026-12-16T08:00:00.000Z')
  const reorderDone = m.moveTask(intoDone, 'e', 'done', 0, '2026-12-25T00:00:00.000Z')
  assert.deepEqual(idsOf(reorderDone, 'done'), ['e', 'a'])
  assert.equal(m.findTask(reorderDone, 'e').task.completedAt, '2026-12-16T08:00:00.000Z')
  assert.equal(m.findTask(reorderDone, 'a').task.completedAt, NOW)
  const outOfDone = m.moveTask(board, 'e', 'doing', 0, NOW)
  assert.equal(m.findTask(outOfDone, 'e').task.completedAt, null)
  assert.deepEqual(idsOf(outOfDone, 'doing'), ['e', 'd'])
  assert.equal(m.findTask(board, 'e').task.completedAt, '2026-12-16T08:00:00.000Z', 'original is untouched')
  assert.equal(m.moveTask(board, 'a', 'later', 0, NOW), board)
  assert.equal(m.moveTask(board, 'missing', 'todo', 0, NOW), board)
})

test('quick completion sets completion time into Done and clears it when reopened', () => {
  const board = boardWith({ todo: [task('a')], doing: [task('b')], done: [task('c', { completedAt: '2026-12-18T08:00:00.000Z' })] })
  const completed = m.toggleTaskCompletion(board, 'b', NOW)
  assert.deepEqual(idsOf(completed, 'doing'), [])
  assert.deepEqual(idsOf(completed, 'done'), ['c', 'b'])
  assert.equal(m.findTask(completed, 'b').task.completedAt, NOW)
  const reopened = m.toggleTaskCompletion(completed, 'c', NOW)
  assert.deepEqual(idsOf(reopened, 'done'), ['b'])
  assert.deepEqual(idsOf(reopened, 'todo'), ['a', 'c'])
  assert.equal(m.findTask(reopened, 'c').task.completedAt, null)
  assert.equal(m.toggleTaskCompletion(board, 'missing', NOW), board)
})

test('removeTask and filterBoard do not mutate input or touch other tasks', () => {
  const board = boardWith({
    todo: [task('a', { title: 'Write REPORT', notes: 'Quarterly numbers' }), task('b', { title: 'Call client', notes: 'confirm launch' })],
    doing: [task('c')],
    done: [task('d', { completedAt: TIME })],
  })
  const snapshot = JSON.stringify(board)
  const removed = m.removeTask(board, 'a')
  assert.deepEqual(idsOf(removed, 'todo'), ['b'])
  assert.deepEqual(idsOf(removed, 'done'), ['d'])
  assert.equal(m.removeTask(board, 'missing'), board)
  assert.equal(m.filterBoard(board, ''), board)
  assert.equal(m.filterBoard(board, '   '), board)
  assert.deepEqual(idsOf(m.filterBoard(board, 'report'), 'todo'), ['a'])
  assert.deepEqual(idsOf(m.filterBoard(board, 'LAUNCH'), 'todo'), ['b'])
  assert.equal(m.countCards(m.filterBoard(board, 'nothing-matches')), 0)
  assert.equal(JSON.stringify(board), snapshot)
})

test('archiveTasks archives only Done cards, records archivedAt, and preserves completion time', () => {
  const doneCard = task('done-1', { completedAt: '2026-12-20T08:00:00.000Z', startDate: '2026-12-18', dueDate: '2026-12-20' })
  const legacyDone = task('done-2', { updatedAt: '2026-12-19T08:00:00.000Z', completedAt: null })
  const board = boardWith({ todo: [task('todo-1')], doing: [task('doing-1')], done: [doneCard, legacyDone] })
  const prior = [archived('older', { completedAt: '2026-12-10T08:00:00.000Z', archivedAt: '2026-12-11T08:00:00.000Z' })]
  const one = m.archiveTasks(board, prior, ['todo-1', 'done-1'], NOW)
  assert.deepEqual(one.archived.map(entry => entry.id), ['done-1'])
  assert.equal(one.archive.length, 2)
  assert.equal(one.archive[0].completedAt, '2026-12-20T08:00:00.000Z')
  assert.equal(one.archive[0].archivedAt, NOW)
  assert.equal(one.archive[0].startDate, '2026-12-18')
  assert.equal(one.archive[0].dueDate, '2026-12-20')
  assert.deepEqual(idsOf(one.board, 'done'), ['done-2'])
  assert.deepEqual(idsOf(one.board, 'todo'), ['todo-1'], 'non-done cards are never archived')
  assert.equal(board.columns[2].cards.length, 2, 'original board remains untouched')

  const rest = m.archiveTasks(one.board, one.archive, ['done-2'], '2026-12-24T10:00:00.000Z')
  assert.equal(rest.archive.length, 3)
  assert.equal(rest.archive[0].id, 'done-2')
  assert.equal(rest.archive[0].completedAt, '2026-12-19T08:00:00.000Z', 'legacy done cards fall back to updatedAt')
  assert.equal(rest.archive[0].archivedAt, '2026-12-24T10:00:00.000Z')
  assert.equal(m.countCards(rest.board), 2)

  const noop = m.archiveTasks(board, prior, ['todo-1', 'missing'], NOW)
  assert.equal(noop.board, board)
  assert.equal(noop.archive, prior)
  assert.deepEqual(noop.archived, [])
  const fullArchive = new Array(m.LIMITS.maxArchive).fill(prior[0])
  assert.throws(() => m.archiveTasks(board, fullArchive, ['done-1'], NOW), /Archive limit/)
})

test('archive sorting uses completion time with archivedAt fallback; search matches title and notes keywords', () => {
  const items = [
    archived('b', { title: 'Beta report', notes: 'finance draft', completedAt: '2026-12-20T08:00:00.000Z', archivedAt: '2026-12-21T08:00:00.000Z' }),
    archived('a', { title: 'Alpha launch', notes: 'REPORT appendix', completedAt: '2026-12-22T08:00:00.000Z', archivedAt: '2026-12-23T08:00:00.000Z' }),
    { ...archived('c', { title: 'Gamma cleanup', notes: 'No completion timestamp' }), completedAt: undefined, archivedAt: '2026-12-18T08:00:00.000Z' },
    archived('d', { title: 'Delta report', notes: 'finance final', completedAt: '2026-12-22T08:00:00.000Z', archivedAt: '2026-12-24T08:00:00.000Z' }),
  ]
  assert.equal(m.completionTime(items[2]), '2026-12-18T08:00:00.000Z')
  assert.deepEqual(m.sortArchive(items, 'desc').map(item => item.id), ['d', 'a', 'b', 'c'])
  assert.deepEqual(m.sortArchive(items, 'asc').map(item => item.id), ['c', 'b', 'a', 'd'])
  assert.equal(items[0].id, 'b', 'sortArchive returns a copy')
  assert.deepEqual(m.searchArchive(items, 'report', 'desc').map(item => item.id), ['d', 'a', 'b'])
  assert.deepEqual(m.searchArchive(items, 'report', 'asc').map(item => item.id), ['b', 'a', 'd'])
  assert.deepEqual(m.searchArchive(items, '  finance   REPORT ').map(item => item.id), ['d', 'b'], 'all whitespace-separated terms must match')
  assert.deepEqual(m.searchArchive(items, 'cleanup').map(item => item.id), ['c'])
  assert.deepEqual(m.searchArchive(items, 'missing-term'), [])
  assert.deepEqual(m.searchArchive(items, '   ').map(item => item.id), ['d', 'a', 'b', 'c'])
})

test('restoreArchived moves a task back to To do, clears completion fields, and guards limits', () => {
  const entry = archived('restored', {
    title: 'Bring back', notes: 'context', priority: 'high', startDate: '2026-12-18', dueDate: '2026-12-20',
    completedAt: '2026-12-20T08:00:00.000Z',
  })
  const board = boardWith({ todo: [task('a')], doing: [], done: [] })
  const restored = m.restoreArchived(board, [entry, archived('keep')], 'restored', NOW)
  assert.equal(restored.task.title, 'Bring back')
  assert.equal(restored.task.completedAt, null)
  assert.equal('archivedAt' in restored.task, false)
  assert.equal(restored.task.updatedAt, NOW)
  assert.equal(restored.task.startDate, '2026-12-18')
  assert.equal(restored.task.dueDate, '2026-12-20')
  assert.deepEqual(idsOf(restored.board, 'todo'), ['a', 'restored'])
  assert.deepEqual(restored.archive.map(item => item.id), ['keep'])
  assert.equal(board.columns[0].cards.length, 1)
  const unchanged = m.restoreArchived(board, [entry], 'missing', NOW)
  assert.equal(unchanged.board, board)
  assert.equal(unchanged.task, null)
  const full = boardWith({ todo: Array.from({ length: BOARD_LIMITS.maxTasks }, (_, index) => task(`t${index}`)) })
  assert.throws(() => m.restoreArchived(full, [entry], 'restored', NOW), /Too many tasks/)
  const collision = boardWith({ todo: [task('restored')] })
  assert.throws(() => m.restoreArchived(collision, [entry], 'restored', NOW), /Duplicate task id/)
})

test('removeArchived deletes only the requested entry and preserves reference when absent', () => {
  const items = [archived('a'), archived('b'), archived('c')]
  const reduced = m.removeArchived(items, 'b')
  assert.deepEqual(reduced.map(item => item.id), ['a', 'c'])
  assert.equal(items.length, 3)
  assert.equal(m.removeArchived(items, 'missing'), items)
})

test('sanitizeState matches the Host validator for v1/v2 boards and archive data', () => {
  const sample = {
    board: boardWith({
      todo: [{ id: 'a', title: '  trimmed  ', notes: ' note ', priority: 'medium', startDate: '2026-12-20', dueDate: '2026-12-24', createdAt: TIME, updatedAt: TIME, unknown: true }],
      done: [{ id: 'z', title: 'Done legacy', notes: '', priority: 'none', dueDate: null, createdAt: TIME, updatedAt: NOW }],
    }),
    archive: [archived('old', { extra: 'drop' })],
  }
  sample.board.unknown = true
  sample.board.columns[0].cards[0].completedAt = '2026-12-20T00:00:00.000Z'
  const clientState = m.sanitizeState(sample)
  const serverState = normalizeDocumentState(sample)
  assert.deepEqual(clientState, serverState)
  assert.equal(clientState.board.columns[0].cards[0].completedAt, null)
  assert.equal(clientState.board.columns[2].cards[0].completedAt, NOW)
  assert.equal('extra' in clientState.archive[0], false)

  const legacyBoard = { version: 1, columns: sample.board.columns.map(column => ({ id: column.id, cards: column.cards.map(card => ({ ...card, startDate: undefined, completedAt: undefined })) })) }
  const clientLegacy = m.sanitizeBoard(legacyBoard)
  const serverLegacy = normalizeDocumentState({ board: legacyBoard }).board
  assert.deepEqual(clientLegacy, serverLegacy)
  assert.equal(clientLegacy.version, 2)

  const invalid = [
    null,
    { version: 4, columns: sample.board.columns },
    { version: 2, columns: [] },
    { version: 2, columns: [{ id: 'todo', cards: [] }, { id: 'doing', cards: [] }, { id: 'later', cards: [] }] },
    boardWith({ todo: [task('a'), task('a')] }),
    boardWith({ todo: [task('a', { startDate: '2026-12-25', dueDate: '2026-12-24' })] }),
    boardWith({ todo: [task('a', { dueDate: '2024-02-30' })] }),
    boardWith({ todo: [task('a', { priority: 'critical' })] }),
    boardWith({ done: [task('a', { completedAt: 'not-a-date' })] }),
  ]
  for (const candidate of invalid) {
    assert.throws(() => m.sanitizeBoard(candidate))
    assert.throws(() => normalizeDocumentState({ board: candidate }))
  }
  const invalidArchives = [
    'not-an-array',
    [{ ...archived('x'), archivedAt: 'invalid' }],
    [archived('a')],
    [archived('bad', { startDate: '2026-12-25', dueDate: '2026-12-24' })],
  ]
  for (const archive of invalidArchives) {
    const board = Array.isArray(archive) && archive.some(item => item.id === 'a') ? boardWith({ todo: [task('a')] }) : boardWith()
    assert.throws(() => m.sanitizeState({ board, archive }))
    assert.throws(() => normalizeDocumentState({ board, archive }))
  }
})

test('boardStats counts progress and only flags dates on unfinished tasks; date helpers cross boundaries', () => {
  const board = boardWith({
    todo: [task('overdue', { dueDate: '2026-12-16' }), task('today', { dueDate: '2026-12-17' }), task('future', { dueDate: '2026-12-20' }), task('none')],
    doing: [task('doingOverdue', { dueDate: '2026-12-15' })],
    done: [task('doneOld', { dueDate: '2026-12-01', completedAt: TIME }), task('doneToday', { dueDate: '2026-12-17', completedAt: TIME })],
  })
  assert.deepEqual(m.boardStats(board, '2026-12-17'), { total: 7, done: 2, overdue: 2, dueToday: 1 })
  assert.deepEqual(m.boardStats(m.emptyBoard(), '2026-12-17'), { total: 0, done: 0, overdue: 0, dueToday: 0 })
  assert.equal(m.formatDateKey(new Date(2026, 11, 17, 23, 59)), '2026-12-17')
  assert.equal(m.addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(m.addDays('2026-03-01', -1), '2026-02-28')
  assert.equal(m.addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(m.addDays('2024-02-29', 1), '2024-03-01')
  assert.equal(m.daysBetween('2026-12-16', '2026-12-29'), 13)
  assert.equal(m.daysBetween('2024-02-28', '2024-03-01'), 2)
  assert.equal(m.daysBetween('2026-12-31', '2027-01-01'), 1)
  assert.equal(m.normalizeLocaleTag('zh-TW'), 'zh-CN')
  assert.equal(m.normalizeLocaleTag('en-US'), 'en-US')
  assert.equal(m.normalizeLocaleTag('ja'), 'en-US')
  assert.throws(() => m.sanitizeState({ board: boardWith({ todo: [task('old', { dueDate: '1969-12-31' })] }) }))
  assert.throws(() => normalizeDocumentState({ board: boardWith({ todo: [task('old', { dueDate: '1969-12-31' })] }) }))
  assert.throws(() => m.sanitizeState({ board: boardWith({ todo: [task('far', { dueDate: '2101-01-01' })] }) }))
  assert.throws(() => normalizeDocumentState({ board: boardWith({ todo: [task('far', { dueDate: '2101-01-01' })] }) }))
})

test('buildGanttModel positions scheduled cards, milestones and unscheduled tasks on a today-containing range', () => {
  const board = boardWith({
    todo: [task('range', { startDate: '2026-12-20', dueDate: '2026-12-24' })],
    doing: [task('due-only', { dueDate: '2026-12-26' }), task('start-only', { startDate: '2026-12-21' })],
    done: [task('done1', { startDate: '2026-12-18', dueDate: '2026-12-19', completedAt: TIME }), task('undated')],
  })
  const model = m.buildGanttModel(board, '2026-12-24')
  assert.equal(model.startDate, '2026-12-16', 'two-day leading padding before earliest date')
  assert.equal(model.endDate, '2026-12-29', 'three-day trailing padding after latest date')
  assert.equal(model.totalDays, 14)
  assert.equal(model.dayWidth, 36)
  assert.equal(model.labelStep, 1)
  assert.equal(model.todayOffset, 8)
  assert.deepEqual(model.rows.map(row => row.task.id), ['range', 'due-only', 'start-only', 'done1'])
  const [range, dueOnly, startOnly, done1] = model.rows
  assert.equal(range.startOffset, 4)
  assert.equal(range.durationDays, 5)
  assert.equal(range.milestone, false)
  assert.equal(dueOnly.startOffset, 10)
  assert.equal(dueOnly.durationDays, 1)
  assert.equal(dueOnly.milestone, true)
  assert.equal(startOnly.startOffset, 5)
  assert.equal(startOnly.durationDays, 1)
  assert.equal(startOnly.milestone, false)
  assert.equal(done1.startOffset, 2)
  assert.equal(done1.durationDays, 2)
  assert.deepEqual(model.unscheduled.map(item => item.task.id), ['undated'])
  assert.equal(model.unscheduled[0].columnId, 'done')

  const emptyModel = m.buildGanttModel(m.emptyBoard(), '2026-12-24')
  assert.equal(emptyModel.startDate, '2026-12-22')
  assert.equal(emptyModel.endDate, '2027-01-04')
  assert.equal(emptyModel.totalDays, 14)
  assert.equal(emptyModel.rows.length, 0)
  assert.equal(emptyModel.unscheduled.length, 0)

  const farBoard = boardWith({ todo: [task('far', { startDate: '2027-03-01', dueDate: '2027-03-05' })] })
  const far = m.buildGanttModel(farBoard, '2026-12-24')
  assert.equal(far.startDate, '2026-12-22', 'today always anchors the range even when tasks are far in the future')
  assert.equal(far.endDate, '2027-03-08')
  assert.ok(far.totalDays > 45)
  assert.ok(far.todayOffset >= 0 && far.todayOffset < far.totalDays)
  assert.equal(far.dayWidth, m.ganttDayWidth(far.totalDays))
  assert.ok(far.dayWidth < 36)
  assert.ok(far.labelStep === 7 || far.dayWidth === 26)
  const huge = m.buildGanttModel(boardWith({ todo: [task('long', { startDate: '2026-12-24', dueDate: '2030-12-24' })] }), '2026-12-24')
  assert.ok(huge.totalDays > 730)
  assert.equal(huge.dayWidth, 16)
  assert.equal(huge.labelStep, 30)
})

test('Gantt width thresholds and month segments remain consistent across a year boundary', () => {
  assert.equal(m.ganttDayWidth(14), 36)
  assert.equal(m.ganttDayWidth(45), 36)
  assert.equal(m.ganttDayWidth(46), 26)
  assert.equal(m.ganttDayWidth(110), 26)
  assert.equal(m.ganttDayWidth(111), 16)
  const months = m.buildGanttMonths('2026-12-28', 6, 'zh-CN')
  assert.deepEqual(months.map(month => [month.key, month.offset, month.days]), [['2026-12', 0, 4], ['2027-01', 4, 2]])
  assert.equal(months.reduce((sum, month) => sum + month.days, 0), 6)
  assert.ok(months.every(month => typeof month.label === 'string' && month.label.length > 0))
  assert.match(m.formatCompletedAt('2026-12-24T09:00:00.000Z', 'en-US'), /2026/)
})

test('local cache v3 stores board and archive; legacy v2 cache is preserved; stored view falls back safely', (t) => {
  const store = withStorage(t)
  const state = { board: boardWith({ todo: [task('draft', { title: 'Unsynced draft' })] }), archive: [archived('done-draft')] }
  assert.equal(m.readLocalCache(), null)
  assert.equal(m.tryWriteLocalCache(state, true, 7), true)
  const cached = m.readLocalCache()
  assert.equal(cached.dirty, true)
  assert.equal(cached.baseRevision, 7)
  assert.deepEqual(cached.board, state.board)
  assert.deepEqual(cached.archive, state.archive)
  assert.equal(JSON.parse(store.get('dsh-task-board.cache.v3')).version, 3)

  m.writeLocalCache(state, false, 0)
  assert.equal(m.readLocalCache().dirty, false)
  assert.equal(m.readLocalCache().baseRevision, 0)
  m.writeLocalCache(state, true, null)
  assert.equal(m.readLocalCache().baseRevision, null)
  store.set('dsh-task-board.cache.v3', '{"version":3,"dirty":true,"board":{"version":2,"columns":[]}}')
  assert.equal(m.readLocalCache(), null, 'malformed v3 cache is ignored')
  store.set('dsh-task-board.cache.v3', 'not-json')
  assert.equal(m.readLocalCache(), null)

  // No v3 cache: a valid v2 dirty draft is still readable with an empty archive.
  store.delete('dsh-task-board.cache.v3')
  const legacyBoard = boardWith({ todo: [task('legacy', { title: 'Legacy draft' })] })
  store.set('dsh-task-board.cache.v2', JSON.stringify({ version: 2, board: legacyBoard, dirty: true, baseRevision: 4 }))
  const legacy = m.readLocalCache()
  assert.equal(legacy.dirty, true)
  assert.equal(legacy.baseRevision, 4)
  assert.deepEqual(legacy.archive, [])
  assert.equal(legacy.board.columns[0].cards[0].title, 'Legacy draft')

  globalThis.localStorage = { getItem() { return null }, setItem() { throw new Error('quota') } }
  assert.equal(m.tryWriteLocalCache(state, true, 1), false)

  assert.equal(m.readStoredView(), 'board')
  assert.equal(m.readStoredView(), 'board', 'quota-throwing storage still returns the default view')
  globalThis.localStorage = { getItem(key) { return key === 'dsh-task-board.view.v1' ? 'gantt' : null }, setItem() {} }
  assert.equal(m.readStoredView(), 'gantt')
  assert.equal(m.readStoredView(), 'gantt')
  globalThis.localStorage = { getItem() { return 'unknown' }, setItem() {} }
  assert.equal(m.readStoredView(), 'board')
})

test('writeStoredView persists valid views and ignores invalid views or storage failures', (t) => {
  const store = withStorage(t)
  m.writeStoredView('archive')
  assert.equal(store.get('dsh-task-board.view.v1'), 'archive')
  m.writeStoredView('gantt')
  assert.equal(m.readStoredView(), 'gantt')
  m.writeStoredView('nonsense')
  assert.equal(m.readStoredView(), 'gantt')
  globalThis.localStorage = { setItem() { throw new Error('quota') }, getItem() { return null } }
  m.writeStoredView('archive')
  assert.equal(m.readStoredView(), 'board')
})

test('state reconciliation pushes, recovers, or syncs boards and archives without silent loss', () => {
  const serverBoard = boardWith({ todo: [task('server', { title: 'From Host' })] })
  const localBoard = boardWith({ todo: [task('local', { title: 'From this device' })] })
  const serverArchive = [archived('server-archived')]
  const localArchive = [archived('local-archived')]
  const remote = { board: serverBoard, archive: serverArchive, revision: 4 }
  const remoteState = { board: serverBoard, archive: serverArchive }

  assert.deepEqual(m.resolveLoadedState(remote, null), { action: 'sync', state: remoteState, revision: 4 })
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: localBoard, archive: localArchive, dirty: false, baseRevision: 1 }),
    { action: 'sync', state: remoteState, revision: 4 },
    'a clean cache is replaced by the Host state',
  )
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: localBoard, archive: localArchive, dirty: true, baseRevision: 4 }),
    { action: 'push', state: { board: localBoard, archive: localArchive }, revision: 4 },
    'an unsynced draft based on this revision is rebased and retried',
  )
  assert.deepEqual(
    m.resolveLoadedState({ board: emptyBoard(), archive: [], revision: 0 }, { board: localBoard, archive: localArchive, dirty: true, baseRevision: null }),
    { action: 'push', state: { board: localBoard, archive: localArchive }, revision: 0 },
    'fallback edits are promoted to an empty Host',
  )
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: localBoard, archive: localArchive, dirty: true, baseRevision: 1 }),
    { action: 'recover', serverState: remoteState, draftState: { board: localBoard, archive: localArchive }, revision: 4 },
    'diverged dirty edits are held for explicit recovery',
  )
  // Archive-only changes (board identical) must also survive reconciliation.
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: serverBoard, archive: localArchive, dirty: true, baseRevision: 4 }),
    { action: 'push', state: { board: serverBoard, archive: localArchive }, revision: 4 },
    'an archive-only local change is pushed',
  )
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: serverBoard, archive: localArchive, dirty: true, baseRevision: 1 }),
    { action: 'recover', serverState: remoteState, draftState: { board: serverBoard, archive: localArchive }, revision: 4 },
    'a diverged archive-only change is preserved for recovery',
  )
  assert.deepEqual(
    m.resolveLoadedState(remote, { board: boardWith({ todo: [task('server', { title: 'From Host' })] }), archive: [archived('server-archived')], dirty: true, baseRevision: 3 }),
    { action: 'sync', state: remoteState, revision: 4 },
    'a dirty cache that already equals the Host is simply marked clean',
  )
  assert.deepEqual(
    m.resolveLoadedState(
      { board: emptyBoard(), archive: [archived('remote-kept')], revision: 2 },
      { board: localBoard, archive: [], dirty: true, baseRevision: 1 },
    ),
    {
      action: 'recover',
      serverState: { board: emptyBoard(), archive: [archived('remote-kept')] },
      draftState: { board: localBoard, archive: [] },
      revision: 2,
    },
    'a non-empty remote archive is never overwritten just because the active board is empty',
  )
})

test('reconnect reconciliation protects both local and newer Host archives', () => {
  const serverBoard = boardWith({ todo: [task('server', { title: 'From Host' })] })
  const localBoard = boardWith({ todo: [task('local', { title: 'Offline edit' })] })
  const serverArchive = [archived('server-archived')]
  const localArchive = [archived('local-archived')]
  const remote = { board: serverBoard, archive: serverArchive, revision: 5 }
  const remoteState = { board: serverBoard, archive: serverArchive }
  const existing = { board: localBoard, archive: localArchive }

  assert.deepEqual(
    m.resolveReconnectState(existing, { board: emptyBoard(), archive: [], revision: 0 }, { board: localBoard, archive: localArchive, dirty: true, baseRevision: null }, false),
    { action: 'push', state: existing, revision: 0 },
  )
  assert.deepEqual(
    m.resolveReconnectState(existing, remote, { board: localBoard, archive: localArchive, dirty: true, baseRevision: 5 }, true),
    { action: 'push', state: existing, revision: 5 },
  )
  assert.deepEqual(
    m.resolveReconnectState(existing, remote, { board: localBoard, archive: localArchive, dirty: true, baseRevision: 4 }, true),
    { action: 'recover', serverState: remoteState, draftState: existing, revision: 5 },
  )
  assert.deepEqual(
    m.resolveReconnectState(existing, remote, { board: localBoard, archive: localArchive, dirty: true, baseRevision: null }, true),
    { action: 'recover', serverState: remoteState, draftState: existing, revision: 5 },
  )
  assert.deepEqual(
    m.resolveReconnectState(remoteState, remote, { board: serverBoard, archive: serverArchive, dirty: false, baseRevision: 5 }, false),
    { action: 'sync', state: remoteState, revision: 5 },
  )
  assert.deepEqual(
    m.resolveReconnectState(
      existing,
      { board: emptyBoard(), archive: [archived('remote-kept')], revision: 2 },
      { board: localBoard, archive: [], dirty: true, baseRevision: 1 },
      true,
    ),
    {
      action: 'recover',
      serverState: { board: emptyBoard(), archive: [archived('remote-kept')] },
      draftState: existing,
      revision: 2,
    },
  )
  assert.equal(m.stateEquals(existing, { board: localBoard, archive: localArchive }), true)
  assert.equal(m.stateEquals(existing, remoteState), false)
})
