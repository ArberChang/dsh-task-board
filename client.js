window.__ModuleLoader__.load({
  id: '@chang904105072/dsh-task-board',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef } = React

    const NS = 'dshTaskBoard'
    const PANEL_ID = 'dsh-task-board'
    const API_ENDPOINT = '/dsh-task-board/api/board'
    const LOCAL_KEY = 'dsh-task-board.cache.v3'
    const LEGACY_LOCAL_KEY = 'dsh-task-board.cache.v2'
    const VIEW_STORAGE_KEY = 'dsh-task-board.view.v1'
    const CACHE_VERSION = 3
    const BOARD_VERSION = 2
    const VIEW_IDS = ['board', 'gantt', 'archive']
    const COLUMN_IDS = ['todo', 'doing', 'done']
    const PRIORITIES = ['none', 'low', 'medium', 'high']
    const LIMITS = { title: 120, notes: 2000, maxTasks: 500, maxArchive: 10000 }
    const TASK_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/
    const COLUMN_META = {
      todo: {
        accent: 'var(--dsw-alias-button-info-fill)',
        titleKey: 'column_todo',
        emptyKey: 'columnEmptyTodo',
      },
      doing: {
        accent: 'var(--dsw-alias-state-warn-primary)',
        titleKey: 'column_doing',
        emptyKey: 'columnEmptyDoing',
      },
      done: {
        accent: 'var(--dsw-alias-state-success-primary)',
        titleKey: 'column_done',
        emptyKey: 'columnEmptyDone',
      },
    }

    // -----------------------------------------------------------------------
    // Copy. The Host locale seat re-renders the registration when this changes.
    // -----------------------------------------------------------------------
    const DICTIONARY = {
      zh: {
        sidebarLabel: '任务看板',
        title: '任务看板',
        subtitle: '{date} · 把今天安排得井井有条',
        newTask: '新建任务',
        loading: '正在加载任务看板…',
        saveSaved: '已自动保存',
        saveSaving: '保存中…',
        saveError: '保存失败 · 点击重试',
        saveLocal: '保存在本机',
        saveTipSaved: '更改已保存到本机 DSH 数据目录',
        saveTipLocal: '未能连接 DSH 数据服务，看板暂存在此浏览器；点击可重试连接',
        searchPlaceholder: '搜索任务标题或备注…',
        searchClear: '清除搜索',
        searchResults: '匹配 {count} 项',
        searchDragPaused: '清除搜索后可拖动卡片',
        progressLabel: '完成进度',
        progressEmpty: '还没有任务',
        progressSummary: '{done} / {total} 已完成',
        progressAria: '已完成 {done} 项，共 {total} 项',
        overdue: '已逾期 {count}',
        dueTodayStat: '今日到期 {count}',
        column_todo: '待办',
        column_doing: '进行中',
        column_done: '已完成',
        columnAdd: '在「{column}」中新建任务',
        columnCount: '{column}：{count} 项',
        columnEmptyTodo: '还没有待办任务，点击 + 添加',
        columnEmptyDoing: '把任务拖到这里，或点击 + 添加',
        columnEmptyDone: '完成的任务会出现在这里',
        columnNoMatches: '没有匹配的任务',
        columnDropHere: '放到这里',
        columnArchiveAll: '归档',
        columnArchiveAllTitle: '归档全部已完成任务',
        cardCheckDone: '标记为已完成：{title}',
        cardCheckUndo: '移回待办：{title}',
        cardArchive: '归档任务：{title}',
        cardEdit: '编辑任务：{title}',
        cardDelete: '删除任务：{title}',
        cardDragHint: '拖动卡片可调整顺序或切换列表；聚焦后按 Alt + 方向键也可移动',
        cardDragRole: '可拖动的任务卡片',
        cardRole: '任务卡片',
        cardAria: '{title}，位于「{column}」',
        cardHelp: '按 Alt 加方向键：上下调整顺序，左右移到相邻列表。',
        cardHelpPaused: '搜索期间移动已暂停。清除搜索后可拖动卡片，或使用 Alt 加方向键移动。',
        priorityNone: '无优先级',
        priorityLow: '低优先级',
        priorityMedium: '中优先级',
        priorityHigh: '高优先级',
        dueOverdue: '已逾期 · {date}',
        dueToday: '今天到期',
        dueTomorrow: '明天到期',
        dueOther: '{date}到期',
        dueStarts: '{date} 开始',
        dueRange: '{start} – {end}',
        editorCreateTitle: '新建任务',
        editorEditTitle: '编辑任务',
        editorClose: '关闭',
        editorTitleLabel: '任务标题',
        editorTitlePlaceholder: '例如：整理今日工作复盘',
        editorTitleRequired: '请输入任务标题。',
        editorNotesLabel: '备注',
        editorOptional: '可选',
        editorNotesPlaceholder: '补充步骤、细节或提醒…',
        editorPriorityLabel: '优先级',
        editorNone: '无',
        editorLow: '低',
        editorMedium: '中',
        editorHigh: '高',
        editorStartLabel: '开始日期',
        editorDueLabel: '截止日期',
        editorDateRangeError: '开始日期不能晚于截止日期。',
        editorToday: '今天',
        editorTomorrow: '明天',
        editorClear: '清除',
        editorColumnLabel: '所在列表',
        editorCancel: '取消',
        editorAdd: '添加任务',
        editorSave: '保存修改',
        confirmDeleteTitle: '删除这个任务？',
        confirmDeleteMessage: '「{title}」将从任务看板中移除，此操作无法撤销。',
        confirmDeleteAction: '删除任务',
        confirmArchiveDeleteTitle: '永久删除这条归档？',
        confirmArchiveDeleteMessage: '「{title}」将从本地归档中永久删除，此操作无法撤销。',
        confirmArchiveDeleteAction: '永久删除',
        confirmCancel: '取消',
        toastAdded: '任务已添加',
        toastUpdated: '任务已更新',
        toastDeleted: '任务已删除',
        toastCompleted: '已完成「{title}」',
        toastReopened: '已将「{title}」移回待办',
        toastArchived: '已归档「{title}」',
        toastArchivedAll: '已归档 {count} 个已完成任务',
        toastRestored: '已将「{title}」恢复到待办',
        toastArchiveDeleted: '已永久删除归档任务',
        toastArchiveLimit: '归档空间已满，请先永久删除一些归档任务。',
        toastConflict: '看板已在其他窗口更新，当前显示最新内容',
        toastMoved: '已移动「{title}」到「{column}」第 {position} 项',
        toastLimit: '每个看板最多保存 500 个任务，请先完成或删除一些任务。',
        toastRebased: '看板已在其他窗口更新；你最新的更改已保留并重新保存。',
        toastReconnected: '已重新连接 DSH 数据服务。',
        toastReconnectFailed: '仍无法连接 DSH 数据服务，更改继续保存在本机。',
        toastDraftDiscarded: '已舍弃本机草稿，显示 DSH 数据目录中的最新版本。',
        recoveryTitle: '发现未同步的本机更改',
        recoveryMessage: '上次保存到 DSH 数据目录时没有成功，而这台设备上的看板与服务器当前版本不同。恢复会用本机看板覆盖服务器版本；舍弃则保留服务器版本并删除本机草稿。',
        recoveryRestore: '恢复本机更改',
        recoveryDiscard: '舍弃本机草稿',
        viewSwitcher: '视图切换',
        viewBoard: '看板',
        viewGantt: '甘特图',
        viewArchive: '归档',
        viewTabAria: '切换到{view}',
        ganttTask: '任务',
        ganttToday: '回到今天',
        ganttSummary: '{start} – {end} · 已排期 {count} 项',
        ganttEmpty: '还没有任务。新建任务并设置开始日期或截止日期后，就会在这里形成时间线。',
        ganttNoneScheduled: '还没有已排期的任务。为下方任务设置开始或截止日期后，就会显示在时间线上。',
        ganttUnscheduled: '未排期任务（{count}）',
        ganttUnscheduledHint: '为这些任务设置开始或截止日期后，就会显示在甘特图中。',
        ganttBarAria: '{title}：{column}，{start} 至 {end}',
        ganttBarAriaMilestone: '{title}：{column}，{date} 到期',
        ganttOpenTask: '编辑任务：{title}',
        ganttTodayMarker: '今天',
        overdueLabel: '已逾期',
        archiveHeading: '归档任务',
        archiveSearchPlaceholder: '搜索归档任务的标题或备注…',
        archiveSearchAria: '搜索归档任务',
        archiveCount: '共 {count} 条归档',
        archiveMatches: '匹配 {matched} 条 · 共 {total} 条归档',
        archiveHint: '归档任务永久保存在本机数据目录；可按标题或备注搜索关键词，默认按完成时间从新到旧排列。',
        archiveSortNewest: '完成时间：最新优先',
        archiveSortOldest: '完成时间：最早优先',
        archiveSortAria: '切换归档排序：当前{order}',
        archiveEmptyTitle: '还没有归档任务',
        archiveEmptyHint: '完成并归档任务后，它们会永久保存在这里，方便日后回顾。',
        archiveNoMatchesTitle: '没有找到匹配的归档任务',
        archiveNoMatchesHint: '试试其他关键词，或清除搜索查看全部归档。',
        archiveClearSearch: '清除搜索',
        archiveCompletedAt: '完成于 {time}',
        archiveRecordedAt: '归档于 {time}',
        archivePlanRange: '计划 {range}',
        archiveRestore: '恢复到待办',
        archiveRestoreAria: '恢复归档任务到待办：{title}',
        archiveDelete: '永久删除',
        archiveDeleteAria: '永久删除归档任务：{title}',
        archiveGoBoard: '返回看板',
      },
      en: {
        sidebarLabel: 'Task board',
        title: 'Daily task board',
        subtitle: '{date} · Plan your day with clarity',
        newTask: 'New task',
        loading: 'Loading your task board…',
        saveSaved: 'Saved automatically',
        saveSaving: 'Saving…',
        saveError: 'Save failed · Retry',
        saveLocal: 'Saved on this device',
        saveTipSaved: 'Changes are saved to the local DSH data directory',
        saveTipLocal: 'DSH storage is unreachable; this board is kept in this browser. Click to reconnect.',
        searchPlaceholder: 'Search titles or notes…',
        searchClear: 'Clear search',
        searchResults: 'Matches: {count}',
        searchDragPaused: 'Clear the search to drag cards',
        progressLabel: 'Progress',
        progressEmpty: 'No tasks yet',
        progressSummary: '{done} of {total} done',
        progressAria: '{done} of {total} tasks completed',
        overdue: 'Overdue: {count}',
        dueTodayStat: 'Due today: {count}',
        column_todo: 'To do',
        column_doing: 'In progress',
        column_done: 'Done',
        columnAdd: 'Add a task to {column}',
        columnCount: '{column}: {count} items',
        columnEmptyTodo: 'No tasks yet. Use + to add one.',
        columnEmptyDoing: 'Drag a task here, or use + to add one.',
        columnEmptyDone: 'Completed tasks will appear here.',
        columnNoMatches: 'No matching tasks',
        columnDropHere: 'Drop here',
        columnArchiveAll: 'Archive',
        columnArchiveAllTitle: 'Archive all completed tasks',
        cardCheckDone: 'Mark as done: {title}',
        cardCheckUndo: 'Move back to To do: {title}',
        cardArchive: 'Archive task: {title}',
        cardEdit: 'Edit task: {title}',
        cardDelete: 'Delete task: {title}',
        cardDragHint: 'Drag to reorder or move between lists. When focused, press Alt and the arrow keys to move.',
        cardDragRole: 'Draggable task card',
        cardRole: 'Task card',
        cardAria: '{title}, in {column}',
        cardHelp: 'Press Alt plus the Up and Down arrow keys to reorder, or Left and Right to move to an adjacent list.',
        cardHelpPaused: 'Moving is paused while searching. Clear the search to drag cards or use Alt plus the arrow keys.',
        priorityNone: 'No priority',
        priorityLow: 'Low priority',
        priorityMedium: 'Medium priority',
        priorityHigh: 'High priority',
        dueOverdue: 'Overdue · {date}',
        dueToday: 'Due today',
        dueTomorrow: 'Due tomorrow',
        dueOther: 'Due {date}',
        dueStarts: 'Starts {date}',
        dueRange: '{start} – {end}',
        editorCreateTitle: 'New task',
        editorEditTitle: 'Edit task',
        editorClose: 'Close',
        editorTitleLabel: 'Title',
        editorTitlePlaceholder: 'e.g. Review today’s priorities',
        editorTitleRequired: 'Enter a title for this task.',
        editorNotesLabel: 'Notes',
        editorOptional: 'Optional',
        editorNotesPlaceholder: 'Add steps, details, or a reminder…',
        editorPriorityLabel: 'Priority',
        editorNone: 'None',
        editorLow: 'Low',
        editorMedium: 'Medium',
        editorHigh: 'High',
        editorStartLabel: 'Start date',
        editorDueLabel: 'Due date',
        editorDateRangeError: 'Start date can’t be after due date.',
        editorToday: 'Today',
        editorTomorrow: 'Tomorrow',
        editorClear: 'Clear',
        editorColumnLabel: 'List',
        editorCancel: 'Cancel',
        editorAdd: 'Add task',
        editorSave: 'Save changes',
        confirmDeleteTitle: 'Delete this task?',
        confirmDeleteMessage: '“{title}” will be removed from the board. This can’t be undone.',
        confirmDeleteAction: 'Delete task',
        confirmArchiveDeleteTitle: 'Permanently delete this archived task?',
        confirmArchiveDeleteMessage: '“{title}” will be permanently removed from the local archive. This can’t be undone.',
        confirmArchiveDeleteAction: 'Delete permanently',
        confirmCancel: 'Cancel',
        toastAdded: 'Task added',
        toastUpdated: 'Task updated',
        toastDeleted: 'Task deleted',
        toastCompleted: 'Completed “{title}”',
        toastReopened: 'Moved “{title}” back to To do',
        toastArchived: 'Archived “{title}”',
        toastArchivedAll: 'Archived {count} completed tasks',
        toastRestored: 'Restored “{title}” to To do',
        toastArchiveDeleted: 'Archived task permanently deleted',
        toastArchiveLimit: 'The archive is full. Permanently delete some archived tasks first.',
        toastConflict: 'The board changed in another window. Showing the latest version.',
        toastMoved: 'Moved “{title}” to {column}, position {position}',
        toastLimit: 'A board can hold up to 500 tasks. Complete or delete a few before adding another.',
        toastRebased: 'The board changed in another window. Your latest changes were kept and saved again.',
        toastReconnected: 'Reconnected to DSH storage.',
        toastReconnectFailed: 'DSH storage is still unreachable. Changes stay on this device.',
        toastDraftDiscarded: 'Local draft discarded. Showing the latest version from DSH storage.',
        recoveryTitle: 'Unsynced changes found on this device',
        recoveryMessage: 'The last save to DSH storage did not finish, and this device’s board differs from the server’s current version. Restore replaces the server version with the board on this device. Discard keeps the server version and removes the local draft.',
        recoveryRestore: 'Restore local changes',
        recoveryDiscard: 'Discard local draft',
        viewSwitcher: 'Switch view',
        viewBoard: 'Board',
        viewGantt: 'Gantt',
        viewArchive: 'Archive',
        viewTabAria: 'Switch to {view}',
        ganttTask: 'Task',
        ganttToday: 'Today',
        ganttSummary: '{start} – {end} · {count} scheduled',
        ganttEmpty: 'No tasks yet. Create a task with a start or due date to see it on the timeline.',
        ganttNoneScheduled: 'No scheduled tasks yet. Add a start or due date to the tasks below to place them on the timeline.',
        ganttUnscheduled: 'Unscheduled tasks ({count})',
        ganttUnscheduledHint: 'Add a start or due date to place these tasks on the Gantt timeline.',
        ganttBarAria: '{title}: {column}, {start} to {end}',
        ganttBarAriaMilestone: '{title}: {column}, due {date}',
        ganttOpenTask: 'Edit task: {title}',
        ganttTodayMarker: 'Today',
        overdueLabel: 'Overdue',
        archiveHeading: 'Archived tasks',
        archiveSearchPlaceholder: 'Search archived titles or notes…',
        archiveSearchAria: 'Search archived tasks',
        archiveCount: '{count} archived',
        archiveMatches: '{matched} of {total} archived',
        archiveHint: 'Archived tasks are stored permanently in the local data directory. Search by words in the title or notes; sorted by completion time, newest first by default.',
        archiveSortNewest: 'Completed: newest first',
        archiveSortOldest: 'Completed: oldest first',
        archiveSortAria: 'Toggle archive sort; currently {order}',
        archiveEmptyTitle: 'No archived tasks yet',
        archiveEmptyHint: 'Once you complete and archive tasks, they’ll stay here permanently for future review.',
        archiveNoMatchesTitle: 'No matching archived tasks',
        archiveNoMatchesHint: 'Try another keyword, or clear the search to see every archived task.',
        archiveClearSearch: 'Clear search',
        archiveCompletedAt: 'Completed {time}',
        archiveRecordedAt: 'Archived {time}',
        archivePlanRange: 'Plan {range}',
        archiveRestore: 'Restore to To do',
        archiveRestoreAria: 'Restore archived task to To do: {title}',
        archiveDelete: 'Delete permanently',
        archiveDeleteAria: 'Permanently delete archived task: {title}',
        archiveGoBoard: 'Back to board',
      },
    }

    // -----------------------------------------------------------------------
    // Board model. Pure functions keep persistence, rendering and tests aligned.
    // -----------------------------------------------------------------------
    function emptyBoard() {
      return {
        version: BOARD_VERSION,
        columns: COLUMN_IDS.map(id => ({ id, cards: [] })),
      }
    }

    function isRecord(value) {
      return value !== null && typeof value === 'object' && !Array.isArray(value)
    }

    function isCalendarDate(value) {
      if (typeof value !== 'string') return false
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
      if (!match) return false
      const year = Number(match[1])
      const month = Number(match[2])
      const day = Number(match[3])
      if (year < 1970 || year > 2100) return false
      const date = new Date(Date.UTC(year, month - 1, day))
      return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    }

    function isTimestamp(value) {
      return typeof value === 'string' && value.length > 0 && value.length <= 40 && Number.isFinite(Date.parse(value))
    }

    function normalizeClientCard(raw, columnId, seen, fallbackCompletedAt = null) {
      if (!isRecord(raw) || typeof raw.id !== 'string' || !TASK_ID_PATTERN.test(raw.id) || seen.has(raw.id)) {
        throw new Error('Invalid task id.')
      }
      seen.add(raw.id)
      if (typeof raw.title !== 'string') throw new Error('Invalid title.')
      const title = raw.title.trim()
      if (!title || title.length > LIMITS.title) throw new Error('Invalid title.')
      if (raw.notes !== undefined && raw.notes !== null && typeof raw.notes !== 'string') throw new Error('Invalid notes.')
      const notes = typeof raw.notes === 'string' ? raw.notes.trim() : ''
      if (notes.length > LIMITS.notes) throw new Error('Invalid notes.')
      const priority = raw.priority === undefined ? 'none' : raw.priority
      if (!PRIORITIES.includes(priority)) throw new Error('Invalid priority.')
      const startDate = raw.startDate === undefined || raw.startDate === null ? null : raw.startDate
      if (startDate !== null && !isCalendarDate(startDate)) throw new Error('Invalid start date.')
      const dueDate = raw.dueDate === undefined || raw.dueDate === null ? null : raw.dueDate
      if (dueDate !== null && !isCalendarDate(dueDate)) throw new Error('Invalid due date.')
      if (startDate !== null && dueDate !== null && startDate > dueDate) throw new Error('Invalid date range.')
      if (!isTimestamp(raw.createdAt) || !isTimestamp(raw.updatedAt)) throw new Error('Invalid timestamps.')
      let completedAt = raw.completedAt === undefined || raw.completedAt === null ? null : raw.completedAt
      if (completedAt !== null && !isTimestamp(completedAt)) throw new Error('Invalid completion time.')
      if (columnId === 'done') {
        if (completedAt === null) completedAt = isTimestamp(fallbackCompletedAt) ? fallbackCompletedAt : raw.updatedAt
      } else {
        completedAt = null
      }
      return {
        id: raw.id, title, notes, priority, startDate, dueDate,
        createdAt: raw.createdAt, updatedAt: raw.updatedAt, completedAt,
      }
    }

    function boardIdSet(board) {
      const ids = new Set()
      if (board && Array.isArray(board.columns)) {
        for (const column of board.columns) for (const card of column.cards) ids.add(card.id)
      }
      return ids
    }

    function sanitizeBoard(input) {
      if (!isRecord(input) || (input.version !== 1 && input.version !== BOARD_VERSION)) throw new Error('Unsupported board.')
      if (!Array.isArray(input.columns) || input.columns.length !== COLUMN_IDS.length) throw new Error('Invalid columns.')
      const byId = new Map()
      for (const column of input.columns) {
        if (!isRecord(column) || !COLUMN_IDS.includes(column.id) || byId.has(column.id) || !Array.isArray(column.cards)) {
          throw new Error('Invalid column.')
        }
        byId.set(column.id, column.cards)
      }
      const seen = new Set()
      let total = 0
      const columns = COLUMN_IDS.map((id) => {
        const cards = byId.get(id).map((raw) => {
          total += 1
          if (total > LIMITS.maxTasks) throw new Error('Too many tasks.')
          return normalizeClientCard(raw, id, seen)
        })
        return { id, cards }
      })
      return { version: BOARD_VERSION, columns }
    }

    function sanitizeArchive(input, seen = new Set()) {
      if (!Array.isArray(input)) throw new Error('Invalid archive.')
      if (input.length > LIMITS.maxArchive) throw new Error('Too many archived tasks.')
      return input.map((raw) => {
        if (!isRecord(raw) || !isTimestamp(raw.archivedAt)) throw new Error('Invalid archive timestamp.')
        const card = normalizeClientCard(raw, 'done', seen, raw.archivedAt)
        return { ...card, archivedAt: raw.archivedAt }
      })
    }

    function sanitizeState(input) {
      if (!isRecord(input)) throw new Error('Invalid board state.')
      const board = sanitizeBoard(input.board)
      const seen = boardIdSet(board)
      const archive = sanitizeArchive(input.archive === undefined ? [] : input.archive, seen)
      return { board, archive }
    }

    function newTaskId() {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
      return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
    }

    function findTask(board, taskId) {
      for (const column of board.columns) {
        const index = column.cards.findIndex(task => task.id === taskId)
        if (index !== -1) return { columnId: column.id, index, task: column.cards[index] }
      }
      return null
    }

    function createTask(board, columnId, fields, nowIso) {
      if (!COLUMN_IDS.includes(columnId)) throw new Error('Unknown column.')
      if (countCards(board) >= LIMITS.maxTasks) throw new Error('Too many tasks.')
      const startDate = isCalendarDate(fields.startDate) ? fields.startDate : null
      const dueDate = isCalendarDate(fields.dueDate) ? fields.dueDate : null
      if (startDate !== null && dueDate !== null && startDate > dueDate) throw new Error('Invalid date range.')
      const task = {
        id: newTaskId(),
        title: String(fields.title ?? '').trim(),
        notes: String(fields.notes ?? '').trim(),
        priority: PRIORITIES.includes(fields.priority) ? fields.priority : 'none',
        startDate,
        dueDate,
        createdAt: nowIso,
        updatedAt: nowIso,
        completedAt: columnId === 'done' ? nowIso : null,
      }
      if (!task.title || task.title.length > LIMITS.title || task.notes.length > LIMITS.notes) {
        throw new Error('Invalid task fields.')
      }
      return {
        task,
        board: {
          ...board,
          columns: board.columns.map(column => (
            column.id === columnId ? { ...column, cards: [...column.cards, task] } : column
          )),
        },
      }
    }

    function updateTask(board, taskId, fields, columnId, nowIso) {
      const location = findTask(board, taskId)
      if (!location) return board
      const target = COLUMN_IDS.includes(columnId) ? columnId : location.columnId
      const startDate = isCalendarDate(fields.startDate) ? fields.startDate : null
      const dueDate = isCalendarDate(fields.dueDate) ? fields.dueDate : null
      if (startDate !== null && dueDate !== null && startDate > dueDate) throw new Error('Invalid date range.')
      let completedAt = location.task.completedAt
      if (target === 'done') {
        if (location.columnId !== 'done' || !isTimestamp(completedAt)) completedAt = nowIso
      } else {
        completedAt = null
      }
      const updated = {
        ...location.task,
        title: String(fields.title ?? location.task.title).trim(),
        notes: String(fields.notes ?? '').trim(),
        priority: PRIORITIES.includes(fields.priority) ? fields.priority : 'none',
        startDate,
        dueDate,
        updatedAt: nowIso,
        completedAt,
      }
      if (!updated.title || updated.title.length > LIMITS.title || updated.notes.length > LIMITS.notes) {
        throw new Error('Invalid task fields.')
      }
      if (target === location.columnId) {
        return {
          ...board,
          columns: board.columns.map(column => (
            column.id === location.columnId
              ? { ...column, cards: column.cards.map(task => task.id === taskId ? updated : task) }
              : column
          )),
        }
      }
      return {
        ...board,
        columns: board.columns.map(column => {
          if (column.id === location.columnId) return { ...column, cards: column.cards.filter(task => task.id !== taskId) }
          if (column.id === target) return { ...column, cards: [...column.cards, updated] }
          return column
        }),
      }
    }

    /**
     * Move a card to a final index among the target list after removing it from
     * its current list. A no-op returns the same board reference.
     */
    function moveTask(board, taskId, toColumnId, index, nowIso) {
      if (!COLUMN_IDS.includes(toColumnId)) return board
      const location = findTask(board, taskId)
      if (!location) return board
      const stripped = board.columns.map(column => ({
        ...column,
        cards: column.cards.filter(task => task.id !== taskId),
      }))
      const target = stripped.find(column => column.id === toColumnId)
      const clamped = Math.max(0, Math.min(Number.isInteger(index) ? index : target.cards.length, target.cards.length))
      if (location.columnId === toColumnId && location.index === clamped) return board
      let completedAt = location.task.completedAt
      if (toColumnId === 'done') {
        if (location.columnId !== 'done' || !isTimestamp(completedAt)) completedAt = nowIso
      } else {
        completedAt = null
      }
      const moved = { ...location.task, updatedAt: nowIso, completedAt }
      target.cards.splice(clamped, 0, moved)
      return { ...board, columns: stripped }
    }

    function toggleTaskCompletion(board, taskId, nowIso) {
      const location = findTask(board, taskId)
      if (!location) return board
      const target = location.columnId === 'done' ? 'todo' : 'done'
      return moveTask(board, taskId, target, Number.MAX_SAFE_INTEGER, nowIso)
    }

    function removeTask(board, taskId) {
      if (!findTask(board, taskId)) return board
      return {
        ...board,
        columns: board.columns.map(column => ({
          ...column,
          cards: column.cards.filter(task => task.id !== taskId),
        })),
      }
    }

    function completionTime(entry) {
      return isTimestamp(entry.completedAt) ? entry.completedAt : entry.archivedAt
    }

    /**
     * Move done cards into the permanent archive. Only cards currently in the
     * Done column are affected; completion time is preserved when known.
     */
    function archiveTasks(board, archive, taskIds, nowIso) {
      const ids = new Set(taskIds)
      const done = board.columns.find(column => column.id === 'done')
      if (!done) return { board, archive, archived: [] }
      const moving = done.cards.filter(task => ids.has(task.id))
      if (moving.length === 0) return { board, archive, archived: [] }
      if (archive.length + moving.length > LIMITS.maxArchive) throw new Error('Archive limit reached.')
      const entries = moving.map(task => ({
        ...task,
        completedAt: isTimestamp(task.completedAt) ? task.completedAt : task.updatedAt,
        archivedAt: nowIso,
      }))
      return {
        board: {
          ...board,
          columns: board.columns.map(column => (
            column.id === 'done'
              ? { ...column, cards: column.cards.filter(task => !ids.has(task.id)) }
              : column
          )),
        },
        archive: [...entries, ...archive],
        archived: entries,
      }
    }

    /** Restore an archived task as active work at the end of To do. */
    function restoreArchived(board, archive, archiveId, nowIso) {
      const entry = archive.find(item => item.id === archiveId)
      if (!entry) return { board, archive, task: null }
      if (countCards(board) >= LIMITS.maxTasks) throw new Error('Too many tasks.')
      const activeIds = boardIdSet(board)
      if (activeIds.has(entry.id)) throw new Error('Duplicate task id.')
      const task = { ...entry, completedAt: null, updatedAt: nowIso }
      delete task.archivedAt
      return {
        board: {
          ...board,
          columns: board.columns.map(column => (
            column.id === 'todo' ? { ...column, cards: [...column.cards, task] } : column
          )),
        },
        archive: archive.filter(item => item.id !== archiveId),
        task,
      }
    }

    function removeArchived(archive, archiveId) {
      if (!archive.some(item => item.id === archiveId)) return archive
      return archive.filter(item => item.id !== archiveId)
    }

    /** Sort a copy by completion time. Legacy/missing values fall back to archivedAt. */
    function sortArchive(archive, order = 'desc') {
      const factor = order === 'asc' ? 1 : -1
      return [...archive].sort((a, b) => {
        const completedDelta = Date.parse(completionTime(a)) - Date.parse(completionTime(b))
        if (completedDelta !== 0) return completedDelta * factor
        const archivedDelta = Date.parse(a.archivedAt) - Date.parse(b.archivedAt)
        if (archivedDelta !== 0) return archivedDelta * factor
        return a.id.localeCompare(b.id)
      })
    }

    /**
     * Keyword search across archived titles and notes. Whitespace separates
     * terms; every term must match somewhere in the title or notes.
     */
    function searchArchive(archive, query, order = 'desc') {
      const terms = String(query ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean)
      const matched = terms.length === 0
        ? archive
        : archive.filter((item) => {
          const haystack = `${item.title}\n${item.notes}`.toLowerCase()
          return terms.every(term => haystack.includes(term))
        })
      return sortArchive(matched, order)
    }

    function countCards(board) {
      return board.columns.reduce((total, column) => total + column.cards.length, 0)
    }

    function boardStats(board, today) {
      let total = 0
      let done = 0
      let overdue = 0
      let dueToday = 0
      for (const column of board.columns) {
        total += column.cards.length
        if (column.id === 'done') {
          done += column.cards.length
          continue
        }
        for (const task of column.cards) {
          if (!task.dueDate) continue
          if (task.dueDate === today) dueToday += 1
          if (task.dueDate < today) overdue += 1
        }
      }
      return { total, done, overdue, dueToday }
    }

    function filterBoard(board, query) {
      const needle = query.trim().toLowerCase()
      if (!needle) return board
      return {
        ...board,
        columns: board.columns.map(column => ({
          ...column,
          cards: column.cards.filter(task => (
            task.title.toLowerCase().includes(needle) || task.notes.toLowerCase().includes(needle)
          )),
        })),
      }
    }

    function formatDateKey(date) {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }

    function addDays(dateKey, amount) {
      const [year, month, day] = dateKey.split('-').map(Number)
      return formatDateKey(new Date(year, month - 1, day + amount, 12))
    }

    function parseDateKey(dateKey) {
      const [year, month, day] = dateKey.split('-').map(Number)
      return new Date(year, month - 1, day, 12)
    }

    function normalizeLocaleTag(active) {
      return String(active ?? '').toLowerCase().startsWith('zh') ? 'zh-CN' : 'en-US'
    }

    function formatLongDate(date, localeTag) {
      try {
        return new Intl.DateTimeFormat(localeTag, { month: 'long', day: 'numeric', weekday: 'long' }).format(date)
      } catch {
        return formatDateKey(date)
      }
    }

    function formatShortDate(dateKey, localeTag) {
      try {
        return new Intl.DateTimeFormat(localeTag, { month: 'short', day: 'numeric' }).format(parseDateKey(dateKey))
      } catch {
        return dateKey
      }
    }

    function formatCompletedAt(iso, localeTag) {
      try {
        return new Intl.DateTimeFormat(localeTag, {
          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(new Date(iso))
      } catch {
        return iso
      }
    }

    function formatMonthLabel(dateKey, localeTag) {
      try {
        return new Intl.DateTimeFormat(localeTag, { year: 'numeric', month: 'short' }).format(parseDateKey(dateKey))
      } catch {
        return dateKey.slice(0, 7)
      }
    }

    function daysBetween(fromKey, toKey) {
      const [y1, m1, d1] = fromKey.split('-').map(Number)
      const [y2, m2, d2] = toKey.split('-').map(Number)
      return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
    }

    function ganttDayWidth(totalDays) {
      return totalDays <= 45 ? 36 : totalDays <= 110 ? 26 : 16
    }

    /**
     * Build the Gantt model from active cards. A card with both dates spans
     * start..due; a card with only one date is a single-day bar at that date;
     * cards with no dates stay in the unscheduled list. The visible range
     * always includes today plus a little padding and at least 14 days.
     */
    function buildGanttModel(board, todayKey) {
      const rows = []
      const unscheduled = []
      for (const column of board.columns) {
        for (const task of column.cards) {
          const hasStart = isCalendarDate(task.startDate)
          const hasDue = isCalendarDate(task.dueDate)
          if (!hasStart && !hasDue) {
            unscheduled.push({ task, columnId: column.id })
            continue
          }
          const startDate = hasStart ? task.startDate : task.dueDate
          const rawEnd = hasDue ? task.dueDate : task.startDate
          const endDate = rawEnd >= startDate ? rawEnd : startDate
          rows.push({ task, columnId: column.id, startDate, endDate, milestone: !hasStart && hasDue })
        }
      }
      let minKey = todayKey
      let maxKey = todayKey
      for (const row of rows) {
        if (row.startDate < minKey) minKey = row.startDate
        if (row.endDate > maxKey) maxKey = row.endDate
      }
      const rangeStart = addDays(minKey, -2)
      let rangeEnd = addDays(maxKey, 3)
      let totalDays = daysBetween(rangeStart, rangeEnd) + 1
      if (totalDays < 14) {
        rangeEnd = addDays(rangeStart, 13)
        totalDays = 14
      }
      const dayWidth = ganttDayWidth(totalDays)
      return {
        startDate: rangeStart,
        endDate: rangeEnd,
        totalDays,
        dayWidth,
        labelStep: totalDays > 730 ? 30 : dayWidth === 16 ? 7 : 1,
        todayOffset: daysBetween(rangeStart, todayKey),
        rows: rows.map(row => ({
          ...row,
          startOffset: daysBetween(rangeStart, row.startDate),
          durationDays: daysBetween(row.startDate, row.endDate) + 1,
        })),
        unscheduled,
      }
    }

    function buildGanttMonths(startDate, totalDays, localeTag) {
      const segments = []
      for (let offset = 0; offset < totalDays; offset += 1) {
        const key = addDays(startDate, offset)
        const monthKey = key.slice(0, 7)
        const last = segments[segments.length - 1]
        if (last && last.key === monthKey) last.days += 1
        else segments.push({ key: monthKey, offset, days: 1, label: formatMonthLabel(key, localeTag) })
      }
      return segments
    }

    function readStoredView() {
      try {
        if (typeof localStorage === 'undefined') return 'board'
        const value = localStorage.getItem(VIEW_STORAGE_KEY)
        return VIEW_IDS.includes(value) ? value : 'board'
      } catch {
        return 'board'
      }
    }

    function writeStoredView(view) {
      try {
        if (typeof localStorage !== 'undefined' && VIEW_IDS.includes(view)) {
          localStorage.setItem(VIEW_STORAGE_KEY, view)
        }
      } catch {
        // View selection is a convenience; storage failures must not block UI.
      }
    }

    // -----------------------------------------------------------------------
    // Local cache. It is the complete store when the Host API is unreachable
    // and a write-through mirror when the Host owns the durable board.
    // -----------------------------------------------------------------------
    function readLocalCache() {
      try {
        if (typeof localStorage === 'undefined') return null
        const raw = localStorage.getItem(LOCAL_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (!isRecord(parsed) || parsed.version !== CACHE_VERSION) return null
          const board = sanitizeBoard(parsed.board)
          const archive = sanitizeArchive(parsed.archive === undefined ? [] : parsed.archive, boardIdSet(board))
          return {
            board,
            archive,
            dirty: parsed.dirty === true,
            baseRevision: Number.isInteger(parsed.baseRevision) && parsed.baseRevision >= 0 ? parsed.baseRevision : null,
          }
        }
        // v2 caches predate the archive. Preserve unsynced v2 drafts during
        // the rolling upgrade instead of dropping them.
        const legacy = localStorage.getItem(LEGACY_LOCAL_KEY)
        if (!legacy) return null
        const parsed = JSON.parse(legacy)
        if (!isRecord(parsed) || parsed.version !== 2) return null
        return {
          board: sanitizeBoard(parsed.board),
          archive: [],
          dirty: parsed.dirty === true,
          baseRevision: Number.isInteger(parsed.baseRevision) && parsed.baseRevision >= 0 ? parsed.baseRevision : null,
        }
      } catch {
        return null
      }
    }

    function writeLocalCache(state, dirty, baseRevision) {
      if (typeof localStorage === 'undefined') throw new Error('Local storage is unavailable.')
      localStorage.setItem(LOCAL_KEY, JSON.stringify({
        version: CACHE_VERSION,
        board: state.board,
        archive: state.archive,
        dirty,
        baseRevision: Number.isInteger(baseRevision) && baseRevision >= 0 ? baseRevision : null,
      }))
    }

    function tryWriteLocalCache(state, dirty, baseRevision) {
      try {
        writeLocalCache(state, dirty, baseRevision)
        return true
      } catch {
        return false
      }
    }

    function stateEquals(a, b) {
      return JSON.stringify({ board: a.board, archive: a.archive }) === JSON.stringify({ board: b.board, archive: b.archive })
    }

    /**
     * Decide how to reconcile the local cache with a freshly loaded Host state.
     * Unsynced local edits (board or archive) are never silently replaced by a
     * different remote state. They are rebased only when the Host's revision is
     * unchanged from the draft's base (or while the Host board is still empty);
     * otherwise recovery is offered explicitly.
     */
    function resolveLoadedState(remote, cached) {
      const remoteState = { board: remote.board, archive: remote.archive ?? [] }
      const cachedState = cached ? { board: cached.board, archive: cached.archive ?? [] } : null
      const remoteEmpty = countCards(remote.board) === 0 && remoteState.archive.length === 0
      if (cached?.dirty && cachedState && !stateEquals(cachedState, remoteState)) {
        if (cached.baseRevision === remote.revision || remoteEmpty) {
          return { action: 'push', state: cachedState, revision: remote.revision }
        }
        return { action: 'recover', serverState: remoteState, draftState: cachedState, revision: remote.revision }
      }
      return { action: 'sync', state: remoteState, revision: remote.revision }
    }

    /**
     * Decide what happens when a state kept in local fallback mode reconnects
     * to the Host.
     */
    function resolveReconnectState(existing, remote, cached, hasPending) {
      const remoteState = { board: remote.board, archive: remote.archive ?? [] }
      const dirty = cached?.dirty === true || hasPending === true
      const remoteEmpty = countCards(remote.board) === 0 && remoteState.archive.length === 0
      if (existing && dirty && !stateEquals(existing, remoteState)) {
        if (cached?.baseRevision === remote.revision || remoteEmpty) {
          return { action: 'push', state: existing, revision: remote.revision }
        }
        return { action: 'recover', serverState: remoteState, draftState: existing, revision: remote.revision }
      }
      return { action: 'sync', state: remoteState, revision: remote.revision }
    }

    async function fetchRemoteState() {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 6000)
      try {
        const response = await fetch(API_ENDPOINT, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Task board storage is unavailable.')
        const payload = await response.json()
        if (!payload || payload.ok !== true) throw new Error('Task board storage is unavailable.')
        const board = sanitizeBoard(payload.board)
        const archive = sanitizeArchive(payload.archive === undefined ? [] : payload.archive, boardIdSet(board))
        return {
          board,
          archive,
          revision: Number.isInteger(payload.revision) && payload.revision >= 0 ? payload.revision : 0,
        }
      } finally {
        clearTimeout(timer)
      }
    }

    // -----------------------------------------------------------------------
    // Icons: inline 24px stroke geometry, colored by currentColor.
    // -----------------------------------------------------------------------
    const ICONS = {
      board: [
        h('rect', { key: 'a', x: 3.5, y: 4.5, width: 5.2, height: 13.5, rx: 1.8 }),
        h('rect', { key: 'b', x: 10, y: 4.5, width: 4, height: 16, rx: 1.8 }),
        h('rect', { key: 'c', x: 16.5, y: 4.5, width: 4, height: 9.5, rx: 1.8 }),
      ],
      gantt: [
        h('rect', { key: 'a', x: 3.5, y: 5.5, width: 8, height: 3.2, rx: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('rect', { key: 'b', x: 7.5, y: 10.4, width: 10, height: 3.2, rx: 1.2, fill: 'currentColor', stroke: 'none' }),
        h('rect', { key: 'c', x: 11.5, y: 15.3, width: 9, height: 3.2, rx: 1.2, fill: 'currentColor', stroke: 'none' }),
      ],
      archive: [
        h('rect', { key: 'a', x: 3.5, y: 4.5, width: 17, height: 4.2, rx: 1.4 }),
        h('path', { key: 'b', d: 'M5.5 8.7v9.8a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V8.7' }),
        h('path', { key: 'c', d: 'M10 12.5h4' }),
      ],
      restore: [
        h('path', { key: 'a', d: 'M4 5v5h5' }),
        h('path', { key: 'b', d: 'M5.2 10a7.6 7.6 0 1 1 1.9 7.3' }),
      ],
      sort: [
        h('path', { key: 'a', d: 'M8 5v14M5 8l3-3 3 3M16 19V5M13 16l3 3 3-3' }),
      ],
      plus: [h('path', { key: 'a', d: 'M12 5v14M5 12h14' })],
      search: [
        h('circle', { key: 'a', cx: 10.8, cy: 10.8, r: 6.4 }),
        h('path', { key: 'b', d: 'M15.6 15.6L20 20' }),
      ],
      x: [h('path', { key: 'a', d: 'M6 6l12 12M18 6L6 18' })],
      check: [h('path', { key: 'a', d: 'M5 12.5l4.3 4.3L19 7' })],
      calendar: [
        h('rect', { key: 'a', x: 3.5, y: 5.5, width: 17, height: 14.5, rx: 3 }),
        h('path', { key: 'b', d: 'M8 3.5v4M16 3.5v4M3.5 10.2h17' }),
      ],
      flag: [
        h('path', { key: 'a', d: 'M6 21V4' }),
        h('path', { key: 'b', d: 'M6 4.5h12l-2.5 4L18 12.5H6' }),
      ],
      pencil: [
        h('path', { key: 'a', d: 'M4 20l4.2-1L19 8.2a2 2 0 0 0 0-2.8l-.4-.4a2 2 0 0 0-2.8 0L5 15.8 4 20z' }),
        h('path', { key: 'b', d: 'M13.6 6.4l4 4' }),
      ],
      trash: [
        h('path', { key: 'a', d: 'M4 7h16M9 7V4.5h6V7M6.5 7l.9 12.5h9.2L17.5 7' }),
        h('path', { key: 'b', d: 'M10 10.8v5.4M14 10.8v5.4' }),
      ],
      grip: [
        h('circle', { key: 'a', cx: 9, cy: 6.5, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'b', cx: 15, cy: 6.5, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'c', cx: 9, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'd', cx: 15, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'e', cx: 9, cy: 17.5, r: 1.25, fill: 'currentColor', stroke: 'none' }),
        h('circle', { key: 'f', cx: 15, cy: 17.5, r: 1.25, fill: 'currentColor', stroke: 'none' }),
      ],
    }

    function Icon({ name, size = 16, strokeWidth = 1.8, className }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        focusable: 'false',
        className,
        style: { display: 'block', flex: 'none' },
      }, ...(ICONS[name] || []))
    }

    function TaskBoardIcon({ size = 16, active }) {
      return h(Icon, { name: 'board', size, strokeWidth: active ? 2 : 1.75 })
    }

    // -----------------------------------------------------------------------
    // Presentation components.
    // -----------------------------------------------------------------------
    function SaveBadge({ state, t, onRetry, onReconnect }) {
      const label = state === 'saved' ? t('saveSaved')
        : state === 'saving' ? t('saveSaving')
          : state === 'error' ? t('saveError')
            : state === 'local' ? t('saveLocal') : ''
      if (!label) return null
      if (state === 'error') {
        return h('span', { className: 'tb-saveBadge tb-save-error', role: 'alert' },
          h('span', { className: 'tb-saveDot', 'aria-hidden': true }),
          h('button', { type: 'button', className: 'tb-saveRetry', onClick: onRetry, title: label }, label),
        )
      }
      if (state === 'local') {
        return h('button', {
          type: 'button',
          className: 'tb-saveBadge tb-save-local tb-saveAction',
          onClick: onReconnect,
          title: t('saveTipLocal'),
        }, h('span', { className: 'tb-saveDot', 'aria-hidden': true }), h('span', null, label))
      }
      return h('span', {
        className: `tb-saveBadge tb-save-${state}`,
        role: 'status',
        'aria-live': 'polite',
        title: state === 'saved' ? t('saveTipSaved') : label,
      }, state === 'saving'
        ? h('span', { className: 'tb-spinner tb-spinnerSmall', 'aria-hidden': true })
        : h('span', { className: 'tb-saveDot', 'aria-hidden': true }),
      h('span', null, label))
    }

    function dueBadge(task, done, today, localeTag, t) {
      const hasStart = isCalendarDate(task.startDate)
      const hasDue = isCalendarDate(task.dueDate)
      if (!hasStart && !hasDue) return null
      if (hasStart && hasDue) {
        const start = formatShortDate(task.startDate, localeTag)
        const end = formatShortDate(task.dueDate, localeTag)
        let tone = 'normal'
        if (!done) {
          if (task.dueDate === today) tone = 'today'
          else if (task.dueDate === addDays(today, 1)) tone = 'soon'
          else if (task.dueDate < today) tone = 'overdue'
        }
        return { text: t('dueRange', { start, end }), tone }
      }
      if (hasStart) {
        return {
          text: t('dueStarts', { date: formatShortDate(task.startDate, localeTag) }),
          tone: !done && task.startDate <= today ? 'today' : 'normal',
        }
      }
      const short = formatShortDate(task.dueDate, localeTag)
      if (task.dueDate === today) return { text: t('dueToday'), tone: done ? 'normal' : 'today' }
      if (task.dueDate === addDays(today, 1)) return { text: t('dueTomorrow'), tone: done ? 'normal' : 'soon' }
      if (!done && task.dueDate < today) return { text: t('dueOverdue', { date: short }), tone: 'overdue' }
      return { text: t('dueOther', { date: short }), tone: 'normal' }
    }

    function TaskCard({
      t, task, columnId, done, today, localeTag, dragging, dragEnabled,
      onEdit, onDelete, onArchive, onToggle, onDragStart, onDragEnd, onKeyDown,
    }) {
      const due = dueBadge(task, done, today, localeTag, t)
      const hasMeta = task.priority !== 'none' || due !== null
      return h('article', {
        id: `dsh-tb-task-${task.id}`,
        className: `tb-card${done ? ' tb-cardDone' : ''}${dragging ? ' tb-cardDragging' : ''}${dragEnabled ? '' : ' tb-cardStatic'}`,
        'data-task-id': task.id,
        draggable: dragEnabled ? true : undefined,
        tabIndex: 0,
        role: 'group',
        'aria-label': t('cardAria', { title: task.title, column: t(`column_${columnId}`) }),
        'aria-describedby': 'dsh-tb-card-help',
        'aria-roledescription': t(dragEnabled ? 'cardDragRole' : 'cardRole'),
        onDragStart: event => onDragStart(event, task.id, columnId),
        onDragEnd,
        onClick: (event) => {
          // Clicking anywhere on the card (outside its action buttons) gives
          // the card a clear, persistent focus ring for pointer users too.
          if (event.target && typeof event.target.closest === 'function' && event.target.closest('button')) return
          event.currentTarget.focus()
        },
        onKeyDown: event => onKeyDown(task.id, event),
      },
      h('div', { className: 'tb-cardTop' },
        h('button', {
          type: 'button',
          id: `dsh-tb-check-${task.id}`,
          className: `tb-check${done ? ' tb-checkDone' : ''}`,
          'aria-label': done ? t('cardCheckUndo', { title: task.title }) : t('cardCheckDone', { title: task.title }),
          'aria-pressed': done,
          title: done ? t('cardCheckUndo', { title: task.title }) : t('cardCheckDone', { title: task.title }),
          onClick: (event) => { event.stopPropagation(); onToggle(task.id) },
        }, done ? h(Icon, { name: 'check', size: 12, strokeWidth: 2.8 }) : null),
        h('div', {
          className: 'tb-cardBody',
        },
          h('div', { className: 'tb-cardTitle' }, task.title),
          task.notes ? h('p', { className: 'tb-cardNotes' }, task.notes) : null,
          hasMeta ? h('div', { className: 'tb-cardMeta' },
            task.priority !== 'none' ? h('span', {
              className: `tb-chip tb-chipPriority tb-chipPriority-${task.priority}`,
              title: t(task.priority === 'high' ? 'priorityHigh' : task.priority === 'medium' ? 'priorityMedium' : 'priorityLow'),
            }, h(Icon, { name: 'flag', size: 12, strokeWidth: 2 }),
            t(task.priority === 'high' ? 'priorityHigh' : task.priority === 'medium' ? 'priorityMedium' : 'priorityLow')) : null,
            due ? h('span', { className: `tb-chip tb-chipDue tb-chipDue-${due.tone}` },
              h(Icon, { name: 'calendar', size: 12, strokeWidth: 1.9 }),
              due.text) : null,
          ) : null,
        ),
        h('div', { className: 'tb-cardActions' },
          h('span', {
            className: 'tb-grip',
            title: dragEnabled ? t('cardDragHint') : undefined,
            'aria-hidden': true,
          },
            h(Icon, { name: 'grip', size: 16, strokeWidth: 1.7 })),
          done ? h('button', {
            type: 'button',
            className: 'tb-iconBtn tb-cardAction tb-cardArchiveBtn',
            'aria-label': t('cardArchive', { title: task.title }),
            title: t('cardArchive', { title: task.title }),
            onClick: (event) => { event.stopPropagation(); onArchive(task.id) },
          }, h(Icon, { name: 'archive', size: 15, strokeWidth: 1.75 })) : null,
          h('button', {
            type: 'button',
            className: 'tb-iconBtn tb-cardAction',
            'aria-label': t('cardEdit', { title: task.title }),
            title: t('cardEdit', { title: task.title }),
            onClick: (event) => { event.stopPropagation(); onEdit(task.id) },
          }, h(Icon, { name: 'pencil', size: 15, strokeWidth: 1.7 })),
          h('button', {
            type: 'button',
            className: 'tb-iconBtn tb-iconBtnDanger tb-cardAction',
            'aria-label': t('cardDelete', { title: task.title }),
            title: t('cardDelete', { title: task.title }),
            onClick: (event) => { event.stopPropagation(); onDelete(task.id) },
          }, h(Icon, { name: 'trash', size: 15, strokeWidth: 1.7 })),
        ),
      ))
    }

    function ModalShell({ t, onClose, labelledBy, describedBy, role = 'dialog', dismissible = true, children }) {
      const dialogRef = useRef(null)
      useEffect(() => {
        const previous = document.activeElement
        return () => {
          if (previous && typeof previous.focus === 'function') {
            try { previous.focus() } catch { /* The invoking card may have been removed. */ }
          }
        }
      }, [])

      function handleKeyDown(event) {
        if (event.key === 'Escape') {
          if (!dismissible) return
          event.preventDefault()
          event.stopPropagation()
          onClose()
          return
        }
        if (event.key !== 'Tab') return
        const dialog = dialogRef.current
        if (!dialog) return
        const focusable = Array.from(dialog.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )).filter(element => element.getClientRects().length > 0)
        if (focusable.length === 0) {
          event.preventDefault()
          dialog.focus()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
          event.preventDefault()
          first.focus()
        }
      }

      return h('div', {
        className: 'tb-modalRoot',
        onMouseDown: (event) => { if (dismissible && event.target === event.currentTarget) onClose() },
      }, h('div', {
        ref: dialogRef,
        className: 'tb-dialog',
        role,
        'aria-modal': 'true',
        'aria-labelledby': labelledBy,
        'aria-describedby': describedBy,
        tabIndex: -1,
        onKeyDown: handleKeyDown,
      }, h('span', { className: 'tb-srOnly' }, t('editorClose')), children))
    }

    function EditorModal({ t, editor, onChange, onClose, onSubmit, localeTag, today }) {
      const titleRef = useRef(null)
      const titleId = 'dsh-tb-editor-title'
      useEffect(() => {
        if (editor.error && titleRef.current) titleRef.current.focus()
      }, [editor.error])
      const isEdit = Boolean(editor.taskId)
      const tomorrow = addDays(today, 1)
      const dateError = editor.dateError === true
      return h(ModalShell, { t, onClose, labelledBy: titleId, role: 'dialog' },
        h('form', { className: 'tb-form', onSubmit, noValidate: true },
          h('div', { className: 'tb-dialogHeader' },
            h('h2', { id: titleId, className: 'tb-dialogTitle' }, t(isEdit ? 'editorEditTitle' : 'editorCreateTitle')),
            h('button', {
              type: 'button', className: 'tb-iconBtn tb-closeBtn', 'aria-label': t('editorClose'), title: t('editorClose'), onClick: onClose,
            }, h(Icon, { name: 'x', size: 18 })),
          ),
          h('div', { className: 'tb-dialogBody' },
            h('div', { className: 'tb-field' },
              h('div', { className: 'tb-fieldTop' },
                h('label', { className: 'tb-fieldLabel', htmlFor: 'dsh-tb-task-title' }, t('editorTitleLabel')),
                h('span', { className: 'tb-charCount', 'aria-hidden': true }, `${editor.title.length}/${LIMITS.title}`),
              ),
              h('input', {
                ref: titleRef,
                id: 'dsh-tb-task-title',
                className: `tb-input${editor.error ? ' tb-inputError' : ''}`,
                type: 'text',
                value: editor.title,
                placeholder: t('editorTitlePlaceholder'),
                maxLength: LIMITS.title,
                autoFocus: true,
                autoComplete: 'off',
                spellCheck: false,
                'aria-required': 'true',
                'aria-invalid': editor.error ? true : undefined,
                'aria-describedby': editor.error ? 'dsh-tb-title-error' : undefined,
                onChange: (event) => onChange({ title: event.target.value, error: false }),
              }),
              editor.error ? h('span', { id: 'dsh-tb-title-error', className: 'tb-fieldError', role: 'alert' }, t('editorTitleRequired')) : null,
            ),
            h('div', { className: 'tb-field' },
              h('div', { className: 'tb-fieldTop' },
                h('label', { className: 'tb-fieldLabel', htmlFor: 'dsh-tb-task-notes' }, t('editorNotesLabel')),
                h('span', { className: 'tb-charCount', 'aria-hidden': true }, `${editor.notes.length}/${LIMITS.notes}`),
              ),
              h('textarea', {
                id: 'dsh-tb-task-notes',
                className: 'tb-input tb-textarea',
                value: editor.notes,
                placeholder: t('editorNotesPlaceholder'),
                maxLength: LIMITS.notes,
                rows: 3,
                onChange: (event) => onChange({ notes: event.target.value }),
              }),
            ),
            h('div', { className: 'tb-field' },
              h('span', { className: 'tb-fieldLabel' }, t('editorPriorityLabel')),
              h('div', { className: 'tb-priorityGroup', role: 'group', 'aria-label': t('editorPriorityLabel') },
                ...PRIORITIES.map(priority => h('button', {
                  key: priority,
                  type: 'button',
                  className: `tb-priorityOption${editor.priority === priority ? ' tb-priorityOptionActive' : ''}`,
                  'data-priority': priority,
                  'aria-pressed': editor.priority === priority,
                  onClick: () => onChange({ priority }),
                }, h('span', { className: 'tb-priorityDot', 'aria-hidden': true }), t(`editor${priority === 'none' ? 'None' : priority === 'low' ? 'Low' : priority === 'medium' ? 'Medium' : 'High'}`))),
              ),
            ),
            h('div', { className: 'tb-fieldGrid' },
              h('div', { className: 'tb-field' },
                h('label', { className: 'tb-fieldLabel', htmlFor: 'dsh-tb-task-start' }, t('editorStartLabel')),
                h('input', {
                  id: 'dsh-tb-task-start',
                  className: `tb-input tb-dateInput${dateError ? ' tb-inputError' : ''}`,
                  type: 'date',
                  value: editor.startDate,
                  'aria-invalid': dateError ? true : undefined,
                  'aria-describedby': dateError ? 'dsh-tb-date-error' : undefined,
                  onChange: (event) => onChange({ startDate: event.target.value, dateError: false }),
                }),
                h('div', { className: 'tb-dateQuick' },
                  h('button', { type: 'button', className: `tb-quickBtn${editor.startDate === today ? ' tb-quickBtnActive' : ''}`, onClick: () => onChange({ startDate: today, dateError: false }) }, t('editorToday')),
                  h('button', { type: 'button', className: `tb-quickBtn${editor.startDate === tomorrow ? ' tb-quickBtnActive' : ''}`, onClick: () => onChange({ startDate: tomorrow, dateError: false }) }, t('editorTomorrow')),
                  editor.startDate ? h('button', { type: 'button', className: 'tb-quickBtn tb-quickBtnClear', onClick: () => onChange({ startDate: '', dateError: false }) }, t('editorClear')) : null,
                ),
              ),
              h('div', { className: 'tb-field' },
                h('label', { className: 'tb-fieldLabel', htmlFor: 'dsh-tb-task-due' }, t('editorDueLabel')),
                h('input', {
                  id: 'dsh-tb-task-due',
                  className: `tb-input tb-dateInput${dateError ? ' tb-inputError' : ''}`,
                  type: 'date',
                  value: editor.dueDate,
                  'aria-invalid': dateError ? true : undefined,
                  'aria-describedby': dateError ? 'dsh-tb-date-error' : undefined,
                  onChange: (event) => onChange({ dueDate: event.target.value, dateError: false }),
                }),
                h('div', { className: 'tb-dateQuick' },
                  h('button', { type: 'button', className: `tb-quickBtn${editor.dueDate === today ? ' tb-quickBtnActive' : ''}`, onClick: () => onChange({ dueDate: today, dateError: false }) }, t('editorToday')),
                  h('button', { type: 'button', className: `tb-quickBtn${editor.dueDate === tomorrow ? ' tb-quickBtnActive' : ''}`, onClick: () => onChange({ dueDate: tomorrow, dateError: false }) }, t('editorTomorrow')),
                  editor.dueDate ? h('button', { type: 'button', className: 'tb-quickBtn tb-quickBtnClear', onClick: () => onChange({ dueDate: '', dateError: false }) }, t('editorClear')) : null,
                ),
              ),
              dateError ? h('p', { id: 'dsh-tb-date-error', className: 'tb-fieldError tb-fieldWide', role: 'alert' }, t('editorDateRangeError')) : null,
              h('div', { className: 'tb-field tb-fieldWide' },
                h('label', { className: 'tb-fieldLabel', htmlFor: 'dsh-tb-task-column' }, t('editorColumnLabel')),
                h('select', {
                  id: 'dsh-tb-task-column',
                  className: 'tb-input tb-select',
                  value: editor.columnId,
                  onChange: (event) => onChange({ columnId: event.target.value }),
                }, ...COLUMN_IDS.map(id => h('option', { key: id, value: id }, t(`column_${id}`)))),
              ),
            ),
          ),
          h('div', { className: 'tb-dialogFooter' },
            h('button', { type: 'button', className: 'tb-btn tb-btnSecondary', onClick: onClose }, t('editorCancel')),
            h('button', { type: 'submit', className: 'tb-btn tb-btnPrimary' },
              h(Icon, { name: isEdit ? 'check' : 'plus', size: 15, strokeWidth: 2 }),
              t(isEdit ? 'editorSave' : 'editorAdd'),
            ),
          ),
        ),
      )
    }

    function ConfirmDialog({ t, confirm, onCancel, onConfirm }) {
      const isArchiveDelete = confirm.kind === 'delete-archive'
      const titleId = 'dsh-tb-confirm-title'
      const messageId = 'dsh-tb-confirm-message'
      return h(ModalShell, { t, onClose: onCancel, labelledBy: titleId, describedBy: messageId, role: 'alertdialog' },
        h('div', { className: 'tb-dialogHeader' },
          h('h2', { id: titleId, className: 'tb-dialogTitle' }, t(isArchiveDelete ? 'confirmArchiveDeleteTitle' : 'confirmDeleteTitle')),
          h('button', {
            type: 'button', className: 'tb-iconBtn tb-closeBtn', 'aria-label': t('editorClose'), title: t('editorClose'), onClick: onCancel,
          }, h(Icon, { name: 'x', size: 18 })),
        ),
        h('div', { className: 'tb-dialogBody' },
          h('p', { id: messageId, className: 'tb-confirmMessage' }, isArchiveDelete
            ? t('confirmArchiveDeleteMessage', { title: confirm.title })
            : t('confirmDeleteMessage', { title: confirm.title })),
        ),
        h('div', { className: 'tb-dialogFooter' },
          h('button', { type: 'button', className: 'tb-btn tb-btnSecondary', onClick: onCancel, autoFocus: true }, t('confirmCancel')),
          h('button', { type: 'button', className: 'tb-btn tb-btnDanger', onClick: onConfirm },
            h(Icon, { name: 'trash', size: 15, strokeWidth: 1.9 }),
            t(isArchiveDelete ? 'confirmArchiveDeleteAction' : 'confirmDeleteAction'),
          ),
        ),
      )
    }

    function RecoveryDialog({ t, onRestore, onDiscard }) {
      const titleId = 'dsh-tb-recovery-title'
      const messageId = 'dsh-tb-recovery-message'
      return h(ModalShell, {
        t, onClose: () => {}, labelledBy: titleId, describedBy: messageId, role: 'alertdialog', dismissible: false,
      },
      h('div', { className: 'tb-dialogHeader' },
        h('h2', { id: titleId, className: 'tb-dialogTitle' }, t('recoveryTitle')),
      ),
      h('div', { className: 'tb-dialogBody' },
        h('p', { id: messageId, className: 'tb-confirmMessage' }, t('recoveryMessage')),
      ),
      h('div', { className: 'tb-dialogFooter' },
        h('button', { type: 'button', className: 'tb-btn tb-btnSecondary', onClick: onDiscard }, t('recoveryDiscard')),
        h('button', { type: 'button', className: 'tb-btn tb-btnPrimary', onClick: onRestore, autoFocus: true },
          h(Icon, { name: 'check', size: 15, strokeWidth: 2 }),
          t('recoveryRestore'),
        ),
      ),
      )
    }

    // -----------------------------------------------------------------------
    // Gantt view: scheduled active tasks on a scrollable day timeline, plus
    // an unscheduled tray. Clicking any label, bar, or chip opens the editor.
    // -----------------------------------------------------------------------
    function GanttView({ t, board, today, localeTag, onEdit, onCreate }) {
      const model = useMemo(() => buildGanttModel(board, today), [board, today])
      const months = useMemo(
        () => buildGanttMonths(model.startDate, model.totalDays, localeTag),
        [model.startDate, model.totalDays, localeTag],
      )
      const scrollRef = useRef(null)
      const totalWidth = model.totalDays * model.dayWidth
      const todayLeft = (model.todayOffset + 0.5) * model.dayWidth
      const dayLabels = []
      for (let offset = 0; offset < model.totalDays; offset += model.labelStep) {
        const key = addDays(model.startDate, offset)
        const date = parseDateKey(key)
        dayLabels.push({
          key,
          offset,
          width: Math.min(model.labelStep, model.totalDays - offset) * model.dayWidth,
          text: model.dayWidth >= 30 ? String(date.getDate()) : `${date.getMonth() + 1}/${date.getDate()}`,
        })
      }

      function scrollToToday() {
        const element = scrollRef.current
        if (!element) return
        const target = Math.max(0, todayLeft - 120)
        if (typeof element.scrollTo === 'function') element.scrollTo({ left: target, behavior: 'auto' })
        else element.scrollLeft = target
      }

      useEffect(() => {
        scrollToToday()
      }, [])

      return h('div', { className: 'tb-gantt' },
        h('div', { className: 'tb-ganttTop' },
          h('div', { className: 'tb-ganttLegend' },
            ...['todo', 'doing', 'done'].map(columnId => h('span', { key: columnId, className: 'tb-ganttLegendItem' },
              h('span', { className: 'tb-ganttLegendDot', 'data-column': columnId, 'aria-hidden': true }),
              t(`column_${columnId}`),
            )),
          ),
          h('span', { className: 'tb-ganttSummary' }, t('ganttSummary', {
            start: formatShortDate(model.startDate, localeTag),
            end: formatShortDate(model.endDate, localeTag),
            count: model.rows.length,
          })),
          h('button', {
            type: 'button', className: 'tb-btn tb-btnSecondary tb-ganttTodayBtn', onClick: scrollToToday,
          }, h(Icon, { name: 'calendar', size: 15, strokeWidth: 1.8 }), t('ganttToday')),
        ),
        model.rows.length === 0
          ? h('div', { className: 'tb-ganttEmpty' },
            h('span', { className: 'tb-emptyIcon' }, h(Icon, { name: 'gantt', size: 19, strokeWidth: 1.8 })),
            h('p', { className: 'tb-ganttEmptyText' }, t(model.unscheduled.length > 0 ? 'ganttNoneScheduled' : 'ganttEmpty')),
            model.unscheduled.length === 0 && onCreate
              ? h('button', {
                type: 'button', className: 'tb-btn tb-btnPrimary', onClick: onCreate,
              }, h(Icon, { name: 'plus', size: 15, strokeWidth: 2.1 }), t('newTask'))
              : null,
          )
          : h('div', {
            className: 'tb-ganttScroll',
            ref: scrollRef,
            style: { '--tb-day-width': `${model.dayWidth}px` },
          },
            h('div', { className: 'tb-ganttGrid' },
              h('div', { className: 'tb-ganttHeader' },
                h('div', { className: 'tb-ganttCorner tb-ganttSticky' }, t('ganttTask')),
                h('div', { className: 'tb-ganttHeaderTrack', style: { width: `${totalWidth}px` } },
                  h('div', { className: 'tb-ganttMonths' },
                    ...months.map(month => h('div', {
                      key: month.key,
                      className: 'tb-ganttMonth',
                      style: { left: `${month.offset * model.dayWidth}px`, width: `${month.days * model.dayWidth}px` },
                    }, month.label)),
                  ),
                  h('div', { className: 'tb-ganttDays' },
                    ...dayLabels.map(label => h('div', {
                      key: label.key,
                      className: 'tb-ganttDayLabel',
                      style: { left: `${label.offset * model.dayWidth}px`, width: `${label.width}px` },
                    }, label.text)),
                  ),
                ),
              ),
              ...model.rows.map((row) => {
                const columnLabel = t(`column_${row.columnId}`)
                const startLabel = formatShortDate(row.startDate, localeTag)
                const endLabel = formatShortDate(row.endDate, localeTag)
                const milestone = row.milestone
                const overdue = row.columnId !== 'done' && isCalendarDate(row.task.dueDate) && row.task.dueDate < today
                const rangeText = milestone
                  ? t('dueOther', { date: endLabel })
                  : isCalendarDate(row.task.startDate) && isCalendarDate(row.task.dueDate)
                    ? `${startLabel} – ${endLabel}`
                    : isCalendarDate(row.task.startDate)
                      ? t('dueStarts', { date: startLabel })
                      : t('dueOther', { date: endLabel })
                const barWidth = milestone
                  ? Math.max(model.dayWidth - 10, 18)
                  : Math.max(model.dayWidth * row.durationDays - 4, model.dayWidth - 6)
                const barLeft = milestone
                  ? row.startOffset * model.dayWidth + (model.dayWidth - barWidth) / 2
                  : row.startOffset * model.dayWidth + 2
                const aria = milestone
                  ? t('ganttBarAriaMilestone', { title: row.task.title, column: columnLabel, date: endLabel })
                  : t('ganttBarAria', { title: row.task.title, column: columnLabel, start: startLabel, end: endLabel })
                const barText = !milestone && barWidth >= 54 ? columnLabel : ''
                return h('div', { key: row.task.id, className: 'tb-ganttRow' },
                  h('button', {
                    type: 'button',
                    id: `dsh-tb-gantt-task-${row.task.id}`,
                    className: 'tb-ganttLabel tb-ganttSticky',
                    title: t('ganttOpenTask', { title: row.task.title }),
                    onClick: () => onEdit(row.task.id),
                  },
                  h('span', { className: 'tb-ganttDot', 'data-column': row.columnId, 'aria-hidden': true }),
                  h('span', { className: 'tb-ganttLabelText' },
                    h('span', { className: 'tb-ganttLabelTitle' }, row.task.title),
                    h('span', { className: 'tb-ganttLabelMeta' }, `${columnLabel} · ${rangeText}${overdue ? ` · ${t('overdueLabel')}` : ''}`),
                  ),
                  ),
                  h('div', { className: 'tb-ganttTrack', style: { width: `${totalWidth}px` } },
                    h('span', {
                      className: 'tb-ganttTodayLine',
                      style: { left: `${todayLeft}px` },
                      title: t('ganttTodayMarker'),
                      'aria-hidden': true,
                    }),
                    h('button', {
                      type: 'button',
                      className: `tb-ganttBar tb-ganttBar-${row.columnId}${milestone ? ' tb-ganttBarMilestone' : ''}${overdue ? ' tb-ganttBarOverdue' : ''}`,
                      style: { left: `${barLeft}px`, width: `${barWidth}px` },
                      title: aria,
                      'aria-label': aria,
                      onClick: () => onEdit(row.task.id),
                    }, barText),
                  ),
                )
              }),
            ),
          ),
        model.unscheduled.length > 0 ? h('div', { className: 'tb-ganttUnscheduled' },
          h('div', { className: 'tb-ganttUnschedHeader' },
            h('span', { className: 'tb-ganttUnschedTitle' }, t('ganttUnscheduled', { count: model.unscheduled.length })),
            h('span', { className: 'tb-ganttUnschedHint' }, t('ganttUnscheduledHint')),
          ),
          h('div', { className: 'tb-ganttUnschedList' },
            ...model.unscheduled.map(({ task, columnId }) => h('button', {
              key: task.id,
              type: 'button',
              id: `dsh-tb-gantt-unsched-${task.id}`,
              className: 'tb-ganttUnschedChip',
              title: t('ganttOpenTask', { title: task.title }),
              onClick: () => onEdit(task.id),
            },
            h('span', { className: 'tb-ganttDot', 'data-column': columnId, 'aria-hidden': true }),
            h('span', { className: 'tb-ganttUnschedChipText' }, task.title),
            h('span', { className: 'tb-ganttUnschedState' }, t(`column_${columnId}`)),
            )),
          ),
        ) : null,
      )
    }

    // -----------------------------------------------------------------------
    // Archive view: permanent local history sorted by completion time with
    // keyword search across titles and notes, restore, and explicit deletion.
    // -----------------------------------------------------------------------
    function ArchiveView({
      t, archive, query, onQuery, order, onToggleOrder, localeTag, onRestore, onDelete, onGoBoard,
    }) {
      const items = useMemo(() => searchArchive(archive, query, order), [archive, query, order])
      const filtering = query.trim().length > 0 && archive.length > 0
      const noMatches = archive.length > 0 && items.length === 0
      const sortLabel = t(order === 'desc' ? 'archiveSortNewest' : 'archiveSortOldest')
      return h('div', { className: 'tb-archive' },
        h('h2', { id: 'dsh-tb-archive-heading', className: 'tb-srOnly', tabIndex: -1 }, t('archiveHeading')),
        h('div', { className: 'tb-archiveToolbar' },
          h('div', { className: 'tb-search tb-archiveSearch' },
            h(Icon, { name: 'search', size: 16, className: 'tb-searchIcon' }),
            h('input', {
              id: 'dsh-tb-archive-search',
              type: 'text',
              className: 'tb-searchInput',
              value: query,
              placeholder: t('archiveSearchPlaceholder'),
              'aria-label': t('archiveSearchAria'),
              autoComplete: 'off',
              spellCheck: false,
              onChange: (event) => onQuery(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Escape' && query) {
                  event.preventDefault()
                  event.stopPropagation()
                  onQuery('')
                }
              },
            }),
            query ? h('button', {
              type: 'button',
              className: 'tb-searchClear',
              'aria-label': t('archiveClearSearch'),
              title: t('archiveClearSearch'),
              onClick: () => onQuery(''),
            }, h(Icon, { name: 'x', size: 14, strokeWidth: 2 })) : null,
          ),
          h('div', { className: 'tb-archiveToolbarEnd' },
            h('span', { className: 'tb-archiveCount', role: 'status', 'aria-live': 'polite' }, filtering
              ? t('archiveMatches', { matched: items.length, total: archive.length })
              : t('archiveCount', { count: archive.length })),
            h('button', {
              type: 'button',
              className: 'tb-btn tb-btnSecondary tb-archiveSortBtn',
              'aria-label': t('archiveSortAria', { order: sortLabel }),
              title: t('archiveSortAria', { order: sortLabel }),
              onClick: onToggleOrder,
            }, h(Icon, { name: 'sort', size: 15, strokeWidth: 1.9 }), sortLabel),
          ),
        ),
        h('p', { className: 'tb-archiveHint' }, h(Icon, { name: 'archive', size: 14, strokeWidth: 1.8 }), h('span', null, t('archiveHint'))),
        items.length === 0
          ? h('div', { className: 'tb-archiveEmpty' },
            h('span', { className: 'tb-archiveEmptyIcon' }, h(Icon, { name: 'archive', size: 26, strokeWidth: 1.6 })),
            h('h3', { className: 'tb-archiveEmptyTitle' }, t(noMatches ? 'archiveNoMatchesTitle' : 'archiveEmptyTitle')),
            h('p', { className: 'tb-archiveEmptyHint' }, t(noMatches ? 'archiveNoMatchesHint' : 'archiveEmptyHint')),
            h('div', { className: 'tb-archiveEmptyActions' },
              noMatches
                ? h('button', { type: 'button', className: 'tb-btn tb-btnSecondary', onClick: () => onQuery('') }, t('archiveClearSearch'))
                : h('button', { type: 'button', className: 'tb-btn tb-btnPrimary', onClick: onGoBoard }, h(Icon, { name: 'board', size: 15, strokeWidth: 1.9 }), t('archiveGoBoard')),
            ),
          )
          : h('ol', { className: 'tb-archiveList' },
            ...items.map((entry) => {
              const priorityLabel = entry.priority === 'high' ? t('priorityHigh') : entry.priority === 'medium' ? t('priorityMedium') : entry.priority === 'low' ? t('priorityLow') : null
              const hasStart = isCalendarDate(entry.startDate)
              const hasDue = isCalendarDate(entry.dueDate)
              const rangeText = hasStart && hasDue
                ? `${formatShortDate(entry.startDate, localeTag)} – ${formatShortDate(entry.dueDate, localeTag)}`
                : hasDue
                  ? t('dueOther', { date: formatShortDate(entry.dueDate, localeTag) })
                  : hasStart
                    ? t('dueStarts', { date: formatShortDate(entry.startDate, localeTag) })
                    : null
              const completedText = formatCompletedAt(completionTime(entry), localeTag)
              const archivedText = formatCompletedAt(entry.archivedAt, localeTag)
              return h('li', { key: entry.id, id: `dsh-tb-archived-${entry.id}`, className: 'tb-archiveItem' },
                h('div', { className: 'tb-archiveMain' },
                  h('div', { className: 'tb-archiveHeading' },
                    h('span', { className: 'tb-archiveDoneMark', 'aria-hidden': true }, h(Icon, { name: 'check', size: 13, strokeWidth: 2.8 })),
                    h('h3', { className: 'tb-archiveTitle' }, entry.title),
                    priorityLabel ? h('span', { className: `tb-chip tb-chipPriority tb-chipPriority-${entry.priority}` },
                      h(Icon, { name: 'flag', size: 12, strokeWidth: 2 }), priorityLabel) : null,
                  ),
                  entry.notes ? h('p', { className: 'tb-archiveNotes' }, entry.notes) : null,
                  h('div', { className: 'tb-archiveMetaRow' },
                    h('span', { className: 'tb-archiveMeta tb-archiveCompletedAt' },
                      h(Icon, { name: 'check', size: 13, strokeWidth: 2.2 }),
                      t('archiveCompletedAt', { time: completedText }),
                    ),
                    rangeText ? h('span', { className: 'tb-archiveMeta' },
                      h(Icon, { name: 'calendar', size: 13, strokeWidth: 1.9 }),
                      t('archivePlanRange', { range: rangeText }),
                    ) : null,
                    h('span', { className: 'tb-archiveMeta tb-archiveRecordedAt' },
                      h(Icon, { name: 'archive', size: 13, strokeWidth: 1.8 }),
                      t('archiveRecordedAt', { time: archivedText }),
                    ),
                  ),
                ),
                h('div', { className: 'tb-archiveActions' },
                  h('button', {
                    type: 'button',
                    className: 'tb-btn tb-btnSecondary tb-archiveRestore',
                    'aria-label': t('archiveRestoreAria', { title: entry.title }),
                    title: t('archiveRestoreAria', { title: entry.title }),
                    onClick: () => onRestore(entry.id),
                  }, h(Icon, { name: 'restore', size: 15, strokeWidth: 1.9 }), t('archiveRestore')),
                  h('button', {
                    type: 'button',
                    className: 'tb-btn tb-btnDanger tb-archiveDelete',
                    'aria-label': t('archiveDeleteAria', { title: entry.title }),
                    title: t('archiveDeleteAria', { title: entry.title }),
                    onClick: () => onDelete(entry.id, entry.title),
                  }, h(Icon, { name: 'trash', size: 15, strokeWidth: 1.9 }), t('archiveDelete')),
                ),
              )
            }),
          ),
      )
    }

    // -----------------------------------------------------------------------
    // Main page: optimistic board state, serialized saves, drag and editing.
    // -----------------------------------------------------------------------
    function TaskBoardPage(props) {
      const t = props.translate || props.t || (key => key)
      const getLocaleTag = props.getLocaleTag
      const activeLocale = typeof getLocaleTag === 'function' ? getLocaleTag() : 'en'
      const localeTag = normalizeLocaleTag(activeLocale)

      const [board, setBoard] = useState(null)
      const [archive, setArchive] = useState([])
      const [view, setView] = useState(readStoredView)
      const [saveState, setSaveState] = useState('loading')
      const [query, setQuery] = useState('')
      const [archiveQuery, setArchiveQuery] = useState('')
      const [archiveOrder, setArchiveOrder] = useState('desc')
      const [editor, setEditor] = useState(null)
      const [confirm, setConfirm] = useState(null)
      const [recovery, setRecovery] = useState(null)
      const [notice, setNotice] = useState(null)
      const [live, setLive] = useState(null)
      const [drag, setDrag] = useState(null)

      const boardRef = useRef(null)
      const archiveRef = useRef([])
      const dragRef = useRef(null)
      const revisionRef = useRef(0)
      const modeRef = useRef('remote')
      const savingRef = useRef(false)
      const reconnectingRef = useRef(false)
      const pendingRef = useRef(null)
      const pendingFocusRef = useRef(null)
      const mountedRef = useRef(true)
      const noticeSeq = useRef(0)
      const liveSeq = useRef(0)

      function announce(text, tone = 'success') {
        if (!mountedRef.current) return
        noticeSeq.current += 1
        setNotice({ id: noticeSeq.current, text, tone })
      }

      function announceLive(text) {
        if (!mountedRef.current) return
        liveSeq.current += 1
        setLive({ id: liveSeq.current, text })
      }

      /**
       * Serialize network/local writes. Each successful write advances the
       * revision before the next queued board is sent.
       */
      async function pump() {
        if (savingRef.current) return
        const job = pendingRef.current
        if (!job) return
        pendingRef.current = null
        savingRef.current = true
        if (modeRef.current === 'local') {
          try {
            writeLocalCache({ board: job.board, archive: job.archive }, true, revisionRef.current)
            if (!pendingRef.current && mountedRef.current) {
              boardRef.current = job.board
              archiveRef.current = job.archive
              setBoard(job.board)
              setArchive(job.archive)
            }
            if (mountedRef.current) setSaveState(pendingRef.current ? 'saving' : 'local')
          } catch {
            if (mountedRef.current) setSaveState('error')
          } finally {
            savingRef.current = false
            // Finish draining already-queued edits even if the user navigated
            // away while an earlier request was still in flight.
            if (pendingRef.current) pump()
          }
          return
        }

        if (mountedRef.current) setSaveState('saving')
        try {
          const response = await fetch(API_ENDPOINT, {
            method: 'PUT',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ board: job.board, archive: job.archive, revision: revisionRef.current }),
          })
          let payload = null
          try { payload = await response.json() } catch { payload = null }
          if (response.status === 409 && payload && payload.ok === false && payload.board) {
            const nextRevision = Number.isInteger(payload.revision) ? payload.revision : revisionRef.current
            revisionRef.current = nextRevision
            if (pendingRef.current) {
              // A newer local edit happened while this request was in flight.
              // Keep that edit, rebase it on the Host's revision, and retry.
              tryWriteLocalCache({ board: boardRef.current, archive: archiveRef.current }, true, nextRevision)
              if (mountedRef.current) {
                setSaveState('saving')
                announce(t('toastRebased'), 'info')
              }
              return
            }
            const latest = sanitizeState({
              board: payload.board,
              archive: payload.archive === undefined ? [] : payload.archive,
            })
            boardRef.current = latest.board
            archiveRef.current = latest.archive
            tryWriteLocalCache(latest, false, nextRevision)
            if (mountedRef.current) {
              setBoard(latest.board)
              setArchive(latest.archive)
              setSaveState('saved')
              announce(t('toastConflict'), 'error')
            }
            return
          }
          if (!response.ok || !payload || payload.ok !== true) throw new Error('Task board save failed.')
          const normalized = sanitizeState({
            board: payload.board,
            archive: payload.archive === undefined ? [] : payload.archive,
          })
          const nextRevision = Number.isInteger(payload.revision) ? payload.revision : revisionRef.current
          revisionRef.current = nextRevision
          if (pendingRef.current) {
            // The newer optimistic board is still queued. Keep it and its dirty
            // cache entry; the next request uses the revision just confirmed.
            tryWriteLocalCache({ board: boardRef.current, archive: archiveRef.current }, true, nextRevision)
          } else {
            tryWriteLocalCache(normalized, false, nextRevision)
            boardRef.current = normalized.board
            archiveRef.current = normalized.archive
            if (mountedRef.current) {
              setBoard(normalized.board)
              setArchive(normalized.archive)
            }
          }
          if (mountedRef.current) setSaveState(pendingRef.current ? 'saving' : 'saved')
        } catch {
          if (mountedRef.current) setSaveState('error')
        } finally {
          savingRef.current = false
          if (pendingRef.current) pump()
        }
      }

      function commit(nextBoard, nextArchive = archiveRef.current) {
        if (!nextBoard || (nextBoard === boardRef.current && nextArchive === archiveRef.current)) return false
        boardRef.current = nextBoard
        archiveRef.current = nextArchive
        if (mountedRef.current) {
          setBoard(nextBoard)
          setArchive(nextArchive)
        }
        const nextState = { board: nextBoard, archive: nextArchive }
        tryWriteLocalCache(nextState, true, revisionRef.current)
        pendingRef.current = nextState
        if (!savingRef.current) pump()
        return true
      }

      function selectView(nextView) {
        if (!VIEW_IDS.includes(nextView)) return
        setView(nextView)
        writeStoredView(nextView)
      }

      function retrySave() {
        if (!boardRef.current || savingRef.current) return
        pendingRef.current = { board: boardRef.current, archive: archiveRef.current }
        pump()
      }

      async function reconnectToHost() {
        if (modeRef.current !== 'local' || reconnectingRef.current) return
        reconnectingRef.current = true
        try {
          const remote = await fetchRemoteState()
          if (!mountedRef.current) return
          const cache = readLocalCache()
          const existing = { board: boardRef.current, archive: archiveRef.current }
          const plan = resolveReconnectState(existing, remote, cache, pendingRef.current !== null)
          modeRef.current = 'remote'
          revisionRef.current = plan.revision
          if (plan.action === 'push') {
            boardRef.current = plan.state.board
            archiveRef.current = plan.state.archive
            setBoard(plan.state.board)
            setArchive(plan.state.archive)
            pendingRef.current = { board: plan.state.board, archive: plan.state.archive }
            tryWriteLocalCache(plan.state, true, plan.revision)
            setSaveState('saving')
            pump()
            announce(t('toastReconnected'))
          } else if (plan.action === 'recover') {
            pendingRef.current = null
            boardRef.current = plan.serverState.board
            archiveRef.current = plan.serverState.archive
            setBoard(plan.serverState.board)
            setArchive(plan.serverState.archive)
            setSaveState('saved')
            setRecovery({ state: plan.draftState })
          } else {
            pendingRef.current = null
            boardRef.current = plan.state.board
            archiveRef.current = plan.state.archive
            setBoard(plan.state.board)
            setArchive(plan.state.archive)
            tryWriteLocalCache(plan.state, false, plan.revision)
            setSaveState('saved')
            announce(t('toastReconnected'))
          }
        } catch {
          if (mountedRef.current) announce(t('toastReconnectFailed'), 'error')
        } finally {
          reconnectingRef.current = false
        }
      }

      function restoreRecovery() {
        const draft = recovery?.state
        if (!draft) return
        setRecovery(null)
        boardRef.current = draft.board
        archiveRef.current = draft.archive
        setBoard(draft.board)
        setArchive(draft.archive)
        pendingRef.current = { board: draft.board, archive: draft.archive }
        tryWriteLocalCache(draft, true, revisionRef.current)
        setSaveState('saving')
        if (!savingRef.current) pump()
      }

      function discardRecovery() {
        if (!boardRef.current) return
        setRecovery(null)
        tryWriteLocalCache({ board: boardRef.current, archive: archiveRef.current }, false, revisionRef.current)
        announce(t('toastDraftDiscarded'))
      }

      useEffect(() => {
        mountedRef.current = true
        let cancelled = false
        async function load() {
          const cached = readLocalCache()
          try {
            const remote = await fetchRemoteState()
            if (cancelled) return
            const plan = resolveLoadedState(remote, cached)
            modeRef.current = 'remote'
            revisionRef.current = plan.revision
            if (plan.action === 'push') {
              // The pending local board is based on this exact Host revision
              // (or would overwrite nothing). Rebase and finish saving it.
              boardRef.current = plan.state.board
              archiveRef.current = plan.state.archive
              setBoard(plan.state.board)
              setArchive(plan.state.archive)
              pendingRef.current = { board: plan.state.board, archive: plan.state.archive }
              tryWriteLocalCache(plan.state, true, plan.revision)
              pump()
            } else if (plan.action === 'recover') {
              // Both sides contain work. Keep the server visible but hold the
              // local draft until the user decides; never silently discard it.
              boardRef.current = plan.serverState.board
              archiveRef.current = plan.serverState.archive
              setBoard(plan.serverState.board)
              setArchive(plan.serverState.archive)
              pendingRef.current = null
              setSaveState('saved')
              setRecovery({ state: plan.draftState })
            } else {
              // Either the cache was already clean, or a request whose response
              // was lost did commit and the server matches this cache.
              boardRef.current = plan.state.board
              archiveRef.current = plan.state.archive
              setBoard(plan.state.board)
              setArchive(plan.state.archive)
              tryWriteLocalCache(plan.state, false, plan.revision)
              setSaveState('saved')
            }
          } catch {
            if (cancelled) return
            modeRef.current = 'local'
            revisionRef.current = cached ? cached.baseRevision : null
            const fallback = cached ? { board: cached.board, archive: cached.archive } : { board: emptyBoard(), archive: [] }
            boardRef.current = fallback.board
            archiveRef.current = fallback.archive
            setBoard(fallback.board)
            setArchive(fallback.archive)
            setSaveState('local')
          }
        }
        load()
        return () => {
          cancelled = true
          mountedRef.current = false
        }
      }, [])

      useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => {
          setNotice(current => (current && current.id === notice.id ? null : current))
        }, notice.tone === 'error' ? 5200 : 2800)
        return () => clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        const target = pendingFocusRef.current
        if (!target || !board) return
        pendingFocusRef.current = null
        let element = null
        if (target.taskId) {
          element = document.getElementById(`${target.part === 'check' ? 'dsh-tb-check-' : 'dsh-tb-task-'}${target.taskId}`)
          if (!element) {
            element = document.getElementById(`dsh-tb-gantt-task-${target.taskId}`)
              || document.getElementById(`dsh-tb-gantt-unsched-${target.taskId}`)
          }
        } else if (target.elementId) {
          element = document.getElementById(target.elementId)
        }
        if (element && typeof element.focus === 'function') {
          try { element.focus() } catch { /* The target may have just been removed. */ }
        }
      })

      const today = formatDateKey(new Date())
      const filtered = useMemo(() => (board ? filterBoard(board, query) : null), [board, query])
      const stats = useMemo(() => (board ? boardStats(board, today) : { total: 0, done: 0, overdue: 0, dueToday: 0 }), [board, today])
      const trimmedQuery = query.trim()
      const dragEnabled = trimmedQuery.length === 0
      const filteredTotal = filtered ? countCards(filtered) : 0
      const percent = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0

      function updateEditor(patch) {
        setEditor(current => (current ? { ...current, ...patch } : current))
      }

      function openCreate(columnId = 'todo') {
        if (boardRef.current && countCards(boardRef.current) >= LIMITS.maxTasks) {
          announce(t('toastLimit'), 'error')
          return
        }
        setConfirm(null)
        setQuery('')
        setEditor({ taskId: null, columnId, title: '', notes: '', priority: 'none', startDate: '', dueDate: '', error: false, dateError: false })
      }

      function openEdit(taskId) {
        if (!boardRef.current) return
        const location = findTask(boardRef.current, taskId)
        if (!location) return
        setConfirm(null)
        setEditor({
          taskId,
          columnId: location.columnId,
          title: location.task.title,
          notes: location.task.notes,
          priority: location.task.priority,
          startDate: location.task.startDate || '',
          dueDate: location.task.dueDate || '',
          error: false,
          dateError: false,
        })
      }

      function submitEditor(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (!editor) return
        const title = editor.title.trim()
        if (!title) {
          setEditor(current => (current ? { ...current, error: true } : current))
          return
        }
        const current = boardRef.current
        if (!current) return
        const nowIso = new Date().toISOString()
        const startDate = editor.startDate || null
        const dueDate = editor.dueDate || null
        if (startDate !== null && dueDate !== null && startDate > dueDate) {
          setEditor(current => (current ? { ...current, dateError: true } : current))
          return
        }
        const fields = { title, notes: editor.notes, priority: editor.priority, startDate, dueDate }
        if (editor.taskId) {
          const next = updateTask(current, editor.taskId, fields, editor.columnId, nowIso)
          if (next !== current) {
            pendingFocusRef.current = { taskId: editor.taskId }
            commit(next)
            announce(t('toastUpdated'))
          }
        } else {
          try {
            const created = createTask(current, editor.columnId, fields, nowIso)
            pendingFocusRef.current = { taskId: created.task.id }
            commit(created.board)
            announce(t('toastAdded'))
          } catch {
            announce(t('toastLimit'), 'error')
            return
          }
        }
        setEditor(null)
      }

      function requestDelete(taskId) {
        if (!boardRef.current) return
        const location = findTask(boardRef.current, taskId)
        if (!location) return
        setEditor(null)
        setConfirm({ kind: 'delete', taskId, title: location.task.title })
      }

      function archiveOne(taskId) {
        if (!boardRef.current) return
        const location = findTask(boardRef.current, taskId)
        if (!location || location.columnId !== 'done') return
        let result
        try {
          result = archiveTasks(boardRef.current, archiveRef.current, [taskId], new Date().toISOString())
        } catch {
          announce(t('toastArchiveLimit'), 'error')
          return
        }
        if (result.archived.length === 0) return
        const remaining = result.board.columns.find(column => column.id === 'done').cards
        pendingFocusRef.current = remaining.length > 0
          ? { taskId: remaining[Math.min(location.index, remaining.length - 1)].id }
          : { elementId: 'dsh-tb-view-archive' }
        commit(result.board, result.archive)
        announce(t('toastArchived', { title: location.task.title }))
        announceLive(t('archiveCount', { count: result.archive.length }))
      }

      function archiveDoneAll() {
        const current = boardRef.current
        if (!current) return
        const done = current.columns.find(column => column.id === 'done')
        if (!done || done.cards.length === 0) return
        let result
        try {
          result = archiveTasks(current, archiveRef.current, done.cards.map(task => task.id), new Date().toISOString())
        } catch {
          announce(t('toastArchiveLimit'), 'error')
          return
        }
        if (result.archived.length === 0) return
        pendingFocusRef.current = { elementId: 'dsh-tb-view-archive' }
        commit(result.board, result.archive)
        announce(t('toastArchivedAll', { count: result.archived.length }))
      }

      function restoreTask(archiveId) {
        const current = boardRef.current
        if (!current) return
        let result
        try {
          result = restoreArchived(current, archiveRef.current, archiveId, new Date().toISOString())
        } catch {
          announce(t('toastLimit'), 'error')
          return
        }
        if (!result.task) return
        pendingFocusRef.current = { elementId: 'dsh-tb-archive-heading' }
        commit(result.board, result.archive)
        announce(t('toastRestored', { title: result.task.title }))
      }

      function requestArchiveDelete(archiveId, title) {
        const entry = archiveRef.current.find(item => item.id === archiveId)
        if (!entry) return
        setEditor(null)
        setConfirm({ kind: 'delete-archive', archiveId, title: title || entry.title })
      }

      function confirmAction() {
        if (!confirm || !boardRef.current) return
        if (confirm.kind === 'delete') {
          const current = boardRef.current
          const location = findTask(current, confirm.taskId)
          const next = removeTask(current, confirm.taskId)
          if (next !== current) {
            // Move focus to the next card in the same list, otherwise the
            // previous one, otherwise a neighboring list or the page heading.
            let focusTarget = { elementId: 'dsh-tb-title' }
            if (location) {
              const columnIndex = COLUMN_IDS.indexOf(location.columnId)
              const column = next.columns.find(item => item.id === location.columnId)
              if (column.cards.length > 0) {
                const card = column.cards[Math.min(location.index, column.cards.length - 1)]
                focusTarget = { taskId: card.id }
              } else {
                for (let offset = 1; offset < COLUMN_IDS.length; offset += 1) {
                  const neighbor = next.columns[(columnIndex + offset) % COLUMN_IDS.length]
                  if (neighbor && neighbor.cards.length > 0) {
                    focusTarget = { taskId: neighbor.cards[0].id }
                    break
                  }
                }
              }
            }
            pendingFocusRef.current = focusTarget
            commit(next)
            announce(t('toastDeleted'))
          }
        } else if (confirm.kind === 'delete-archive') {
          const nextArchive = removeArchived(archiveRef.current, confirm.archiveId)
          if (nextArchive !== archiveRef.current) {
            pendingFocusRef.current = { elementId: 'dsh-tb-archive-heading' }
            commit(boardRef.current, nextArchive)
            announce(t('toastArchiveDeleted'))
          }
        }
        setConfirm(null)
      }

      function toggleComplete(taskId) {
        const current = boardRef.current
        if (!current) return
        const location = findTask(current, taskId)
        if (!location) return
        const completing = location.columnId !== 'done'
        const next = toggleTaskCompletion(current, taskId, new Date().toISOString())
        if (next !== current) {
          pendingFocusRef.current = { taskId, part: 'check' }
          commit(next)
          announce(completing ? t('toastCompleted', { title: location.task.title }) : t('toastReopened', { title: location.task.title }))
          const moved = findTask(next, taskId)
          announceLive(moved ? t('toastMoved', {
            title: location.task.title, column: t(`column_${moved.columnId}`), position: moved.index + 1,
          }) : '')
        }
      }

      function handleCardKeyDown(taskId, event) {
        if (event.target !== event.currentTarget || !event.altKey || event.ctrlKey || event.metaKey) return
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
        if (!dragEnabled || !boardRef.current) return
        const current = boardRef.current
        const location = findTask(current, taskId)
        if (!location) return
        event.preventDefault()
        const nowIso = new Date().toISOString()
        let next = current
        if (event.key === 'ArrowUp' && location.index > 0) {
          next = moveTask(current, taskId, location.columnId, location.index - 1, nowIso)
        } else if (event.key === 'ArrowDown') {
          const count = current.columns.find(column => column.id === location.columnId).cards.length
          if (location.index < count - 1) next = moveTask(current, taskId, location.columnId, location.index + 1, nowIso)
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          const columnIndex = COLUMN_IDS.indexOf(location.columnId)
          const targetIndex = Math.max(0, Math.min(COLUMN_IDS.length - 1, columnIndex + (event.key === 'ArrowRight' ? 1 : -1)))
          if (targetIndex !== columnIndex) {
            next = moveTask(current, taskId, COLUMN_IDS[targetIndex], Number.MAX_SAFE_INTEGER, nowIso)
          }
        }
        if (next !== current) {
          pendingFocusRef.current = { taskId }
          commit(next)
          const moved = findTask(next, taskId)
          if (moved) {
            announceLive(t('toastMoved', {
              title: location.task.title, column: t(`column_${moved.columnId}`), position: moved.index + 1,
            }))
          }
        }
      }

      function setDragState(next) {
        dragRef.current = next
        setDrag(next)
      }

      function handleDragStart(event, taskId, fromColumnId) {
        const origin = event.target
        // The whole card is the drag surface, but action buttons stay pure
        // click targets: pressing or nudging one never starts a card drag.
        if (!dragEnabled || (origin && typeof origin.closest === 'function' && origin.closest('button'))) {
          event.preventDefault()
          return
        }
        try {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', taskId)
          const card = event.currentTarget.closest('.tb-card')
          if (card && typeof event.dataTransfer.setDragImage === 'function') {
            event.dataTransfer.setDragImage(card, 16, 16)
          }
        } catch {
          // Some synthetic drag sources expose a read-only dataTransfer.
        }
        setDragState({ taskId, fromColumnId, toColumnId: null, index: 0, lineTop: 0 })
      }

      function handleColumnDragOver(event, toColumnId) {
        const active = dragRef.current
        if (!active) return
        event.preventDefault()
        try { event.dataTransfer.dropEffect = 'move' } catch { /* ignore */ }
        const container = event.currentTarget.querySelector('.tb-cards')
        if (!container) return
        const containerRect = container.getBoundingClientRect()
        const nodes = Array.from(container.querySelectorAll('[data-task-id]'))
          .filter(node => node.getAttribute('data-task-id') !== active.taskId)
        let index = 0
        for (const node of nodes) {
          const rect = node.getBoundingClientRect()
          if (event.clientY > rect.top + rect.height / 2) index += 1
        }
        let lineTop
        if (nodes.length === 0) {
          lineTop = Math.max(12, containerRect.height / 2)
        } else if (index === 0) {
          lineTop = nodes[0].getBoundingClientRect().top - containerRect.top - 5
        } else {
          lineTop = nodes[index - 1].getBoundingClientRect().bottom - containerRect.top + 5
        }
        lineTop = Math.round(lineTop)
        if (active.toColumnId !== toColumnId || active.index !== index || active.lineTop !== lineTop) {
          setDragState({ ...active, toColumnId, index, lineTop })
        }
      }

      function handleBoardDragLeave(event) {
        const active = dragRef.current
        if (!active || active.toColumnId === null) return
        const related = event.relatedTarget
        if (related && event.currentTarget.contains(related)) return
        // Dragleave also bubbles when moving between children. Ignore those
        // transitions: only clear once the pointer actually leaves the board.
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.clientX >= rect.left && event.clientX <= rect.right
          && event.clientY >= rect.top && event.clientY <= rect.bottom) return
        // Pointer left every column: keep the drag alive so releasing outside
        // cancels, but remove the stale target highlight and insertion line.
        setDragState({ ...active, toColumnId: null, index: 0, lineTop: 0 })
      }

      function handleDrop(event, toColumnId) {
        const active = dragRef.current
        if (!active) return
        event.preventDefault()
        setDragState(null)
        const index = active.toColumnId === toColumnId ? active.index : Number.MAX_SAFE_INTEGER
        const current = boardRef.current
        if (!current) return
        const next = moveTask(current, active.taskId, toColumnId, index, new Date().toISOString())
        if (next !== current) {
          commit(next)
          const moved = findTask(next, active.taskId)
          if (moved) {
            announceLive(t('toastMoved', {
              title: moved.task.title, column: t(`column_${moved.columnId}`), position: moved.index + 1,
            }))
          }
        }
      }

      function handleDragEnd() {
        if (dragRef.current) setDragState(null)
      }

      if (!board || !filtered) {
        return h(React.Fragment, null,
          h('style', null, CSS),
          h('div', { className: 'tb-page' },
            h('div', { className: 'tb-loading', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'tb-spinner', 'aria-hidden': true }),
              h('span', null, t('loading')),
            ),
          ),
        )
      }

      const longDate = formatLongDate(new Date(), localeTag)
      const countLabel = (column, count) => t('columnCount', { column: t(COLUMN_META[column].titleKey), count })
      const views = [
        { id: 'board', label: t('viewBoard'), icon: 'board' },
        { id: 'gantt', label: t('viewGantt'), icon: 'gantt' },
        { id: 'archive', label: t('viewArchive'), icon: 'archive' },
      ]
      function handleViewTabKeyDown(event, index) {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
        event.preventDefault()
        let nextIndex
        if (event.key === 'Home') nextIndex = 0
        else if (event.key === 'End') nextIndex = VIEW_IDS.length - 1
        else nextIndex = (index + (event.key === 'ArrowRight' ? 1 : -1) + VIEW_IDS.length) % VIEW_IDS.length
        const nextView = VIEW_IDS[nextIndex]
        selectView(nextView)
        pendingFocusRef.current = { elementId: `dsh-tb-view-${nextView}` }
      }

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'tb-page' },
          h('header', { className: 'tb-header' },
            h('div', { className: 'tb-headingRow' },
              h('div', { className: 'tb-heading' },
                h('h1', { id: 'dsh-tb-title', className: 'tb-title', tabIndex: -1 }, t('title')),
                h('p', { className: 'tb-subtitle' },
                  h(Icon, { name: 'calendar', size: 15, strokeWidth: 1.75 }),
                  h('span', null, t('subtitle', { date: longDate })),
                ),
              ),
              h('div', { className: 'tb-headerActions' },
                h(SaveBadge, { state: saveState, t, onRetry: retrySave, onReconnect: reconnectToHost }),
                view !== 'archive' ? h('button', {
                  type: 'button', className: 'tb-btn tb-btnPrimary tb-newTaskBtn', onClick: () => openCreate('todo'),
                }, h(Icon, { name: 'plus', size: 16, strokeWidth: 2.1 }), t('newTask')) : null,
              ),
            ),
            h('div', { className: 'tb-viewBar' },
              h('div', { className: 'tb-viewTabs', role: 'tablist', 'aria-label': t('viewSwitcher') },
                ...views.map((item, index) => h('button', {
                  key: item.id,
                  id: `dsh-tb-view-${item.id}`,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': view === item.id,
                  'aria-controls': `dsh-tb-panel-${item.id}`,
                  tabIndex: view === item.id ? 0 : -1,
                  className: `tb-viewTab${view === item.id ? ' tb-viewTabActive' : ''}`,
                  title: t('viewTabAria', { view: item.label }),
                  onClick: () => selectView(item.id),
                  onKeyDown: event => handleViewTabKeyDown(event, index),
                },
                h(Icon, { name: item.icon, size: 15, strokeWidth: view === item.id ? 2 : 1.75 }),
                h('span', { className: 'tb-viewTabLabel' }, item.label),
                item.id === 'archive' ? h('span', {
                  className: 'tb-viewCount',
                  'aria-label': t('archiveCount', { count: archive.length }),
                }, String(archive.length)) : null,
                )),
              ),
            ),
            view === 'board' ? h('div', { className: 'tb-toolbar' },
              h('div', { className: 'tb-search' },
                h(Icon, { name: 'search', size: 16, className: 'tb-searchIcon' }),
                h('input', {
                  type: 'text',
                  className: 'tb-searchInput',
                  value: query,
                  placeholder: t('searchPlaceholder'),
                  'aria-label': t('searchPlaceholder'),
                  autoComplete: 'off',
                  spellCheck: false,
                  onChange: (event) => setQuery(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Escape' && query) {
                      event.preventDefault()
                      event.stopPropagation()
                      setQuery('')
                    }
                  },
                }),
                query ? h('button', {
                  type: 'button', className: 'tb-searchClear', 'aria-label': t('searchClear'), title: t('searchClear'), onClick: () => setQuery(''),
                }, h(Icon, { name: 'x', size: 14, strokeWidth: 2 })) : null,
              ),
              trimmedQuery ? h('div', { className: 'tb-searchNotes' },
                h('span', { className: 'tb-resultCount', role: 'status' }, t('searchResults', { count: filteredTotal })),
                h('span', { className: 'tb-dragPaused' }, h(Icon, { name: 'grip', size: 14 }), t('searchDragPaused')),
              ) : null,
              h('div', { className: 'tb-progressBlock' },
                h('div', { className: 'tb-progressTop' },
                  h('span', { className: 'tb-progressLabel' }, t('progressLabel')),
                  h('span', { className: 'tb-progressCount' }, stats.total === 0 ? t('progressEmpty') : t('progressSummary', { done: stats.done, total: stats.total })),
                ),
                h('div', {
                  className: 'tb-progressTrack', role: 'progressbar', 'aria-label': t('progressAria', { done: stats.done, total: stats.total }),
                  'aria-valuemin': 0, 'aria-valuemax': Math.max(stats.total, 1), 'aria-valuenow': stats.done,
                }, h('div', { className: 'tb-progressFill', style: { width: `${percent}%` } })),
              ),
              stats.overdue > 0 || stats.dueToday > 0 ? h('div', { className: 'tb-statChips' },
                stats.overdue > 0 ? h('span', { className: 'tb-statChip tb-statOverdue' }, t('overdue', { count: stats.overdue })) : null,
                stats.dueToday > 0 ? h('span', { className: 'tb-statChip tb-statToday' }, t('dueTodayStat', { count: stats.dueToday })) : null,
              ) : null,
            ) : null,
          ),
          view === 'board' ? h('div', {
            id: 'dsh-tb-panel-board',
            className: 'tb-boardScroll',
            role: 'tabpanel',
            'aria-labelledby': 'dsh-tb-view-board',
            onDragLeave: handleBoardDragLeave,
          },
          h('div', { className: 'tb-board' },
            ...COLUMN_IDS.map((id) => {
              const meta = COLUMN_META[id]
              const visible = filtered.columns.find(column => column.id === id).cards
              const original = board.columns.find(column => column.id === id)
              const isTarget = drag !== null && drag.toColumnId === id
              const childNodes = []
              for (const task of visible) {
                const isDragged = drag !== null && drag.taskId === task.id
                childNodes.push(h(TaskCard, {
                  key: task.id, t, task, columnId: id, done: id === 'done', today, localeTag,
                  dragging: isDragged, dragEnabled,
                  onEdit: openEdit, onDelete: requestDelete, onArchive: archiveOne, onToggle: toggleComplete,
                  onDragStart: handleDragStart, onDragEnd: handleDragEnd, onKeyDown: handleCardKeyDown,
                }))
              }
              if (visible.length === 0) {
                const emptyKey = trimmedQuery ? 'columnNoMatches' : (isTarget ? 'columnDropHere' : meta.emptyKey)
                childNodes.push(h('div', { key: 'empty', className: `tb-emptyCol${isTarget ? ' tb-emptyColDrop' : ''}` },
                  h('span', { className: 'tb-emptyIcon' }, h(Icon, { name: trimmedQuery ? 'search' : 'plus', size: 18, strokeWidth: 1.8 })),
                  h('p', { className: 'tb-emptyText' }, t(emptyKey)),
                ))
              }
              return h('section', {
                key: id,
                className: `tb-column${isTarget ? ' tb-columnDrop' : ''}`,
                'aria-label': t(meta.titleKey),
                style: { '--tb-accent': meta.accent },
                onDragOver: event => handleColumnDragOver(event, id),
                onDrop: event => handleDrop(event, id),
              },
              h('header', { className: 'tb-colHeader' },
                h('span', { className: 'tb-colDot', 'aria-hidden': true }),
                h('h2', { className: 'tb-colTitle' }, t(meta.titleKey)),
                h('span', { className: 'tb-count', 'aria-label': countLabel(id, visible.length) }, String(visible.length)),
                h('span', { className: 'tb-colSpacer' }),
                id === 'done' && original.cards.length > 0 ? h('button', {
                  type: 'button', className: 'tb-archiveAllBtn', title: t('columnArchiveAllTitle'),
                  'aria-label': t('columnArchiveAllTitle'), onClick: archiveDoneAll,
                }, h(Icon, { name: 'archive', size: 14, strokeWidth: 1.8 }), t('columnArchiveAll')) : null,
                h('button', {
                  type: 'button', className: 'tb-iconBtn tb-colAdd', 'aria-label': t('columnAdd', { column: t(meta.titleKey) }),
                  title: t('columnAdd', { column: t(meta.titleKey) }),
                  id: id === 'done' ? 'dsh-tb-add-done' : undefined,
                  onClick: () => openCreate(id),
                }, h(Icon, { name: 'plus', size: 17, strokeWidth: 1.9 })),
              ),
              h('div', { className: `tb-cards${isTarget ? ' tb-cardsDrop' : ''}` },
                ...childNodes,
                isTarget ? h('div', {
                  key: 'drop-indicator',
                  className: 'tb-dropLine',
                  'aria-hidden': true,
                  style: { top: `${drag.lineTop}px` },
                }) : null,
              ),
              )
            }),
          ),
          ) : null,
          view === 'gantt' ? h('div', {
            id: 'dsh-tb-panel-gantt',
            className: 'tb-viewBody',
            role: 'tabpanel',
            'aria-labelledby': 'dsh-tb-view-gantt',
          }, h(GanttView, {
            t, board, today, localeTag, onEdit: openEdit, onCreate: () => openCreate('todo'),
          })) : null,
          view === 'archive' ? h('div', {
            id: 'dsh-tb-panel-archive',
            className: 'tb-viewBody',
            role: 'tabpanel',
            'aria-labelledby': 'dsh-tb-view-archive',
          }, h(ArchiveView, {
            t,
            archive,
            query: archiveQuery,
            onQuery: setArchiveQuery,
            order: archiveOrder,
            onToggleOrder: () => setArchiveOrder(current => (current === 'desc' ? 'asc' : 'desc')),
            localeTag,
            onRestore: restoreTask,
            onDelete: requestArchiveDelete,
            onGoBoard: () => selectView('board'),
          })) : null,
          h('div', { id: 'dsh-tb-card-help', className: 'tb-srOnly' },
            trimmedQuery ? t('cardHelpPaused') : t('cardHelp')),
          h('div', { className: 'tb-srOnly', role: 'status', 'aria-live': 'polite' },
            live ? live.text : ''),
          editor ? h(EditorModal, {
            t, editor, onChange: updateEditor, onClose: () => setEditor(null), onSubmit: submitEditor, localeTag, today,
          }) : null,
          confirm ? h(ConfirmDialog, { t, confirm, onCancel: () => setConfirm(null), onConfirm: confirmAction }) : null,
          recovery ? h(RecoveryDialog, {
            t, onRestore: restoreRecovery, onDiscard: discardRecovery,
          }) : null,
          notice ? h('div', {
            className: `tb-toast${notice.tone === 'error' ? ' tb-toastError' : ''}`,
            role: notice.tone === 'error' ? 'alert' : 'status',
            'aria-live': notice.tone === 'error' ? 'assertive' : 'polite',
          },
          h(Icon, { name: notice.tone === 'error' ? 'flag' : 'check', size: 15, strokeWidth: 2.1 }),
          h('span', null, notice.text),
          ) : null,
        ),
      )
    }

    // -----------------------------------------------------------------------
    // Scoped styling. Color comes exclusively from live DSH alias tokens so
    // both themes stay consistent; dark mode is inherited, never hard-coded.
    // -----------------------------------------------------------------------
    const CSS = `
.tb-page {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 14px;
  line-height: 1.5;
  text-align: left;
  -webkit-font-smoothing: antialiased;
}
.tb-page *,
.tb-page *::before,
.tb-page *::after { box-sizing: border-box; }
/* Zero-specificity reset: any component class below can freely set its own
   foreground color without being overridden by inherited page text color. */
.tb-page :where(button, input, textarea, select) { font: inherit; color: inherit; }
.tb-page button { -webkit-tap-highlight-color: transparent; }
.tb-page button:focus-visible,
.tb-page input:focus-visible,
.tb-page textarea:focus-visible,
.tb-page select:focus-visible,
.tb-card:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
}
.tb-page button:disabled { cursor: default; }
.tb-srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.tb-loading {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
.tb-spinner {
  display: inline-block;
  width: 18px;
  height: 18px;
  flex: none;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
  border-top-color: var(--dsw-alias-state-business-primary);
  animation: tb-spin 0.8s linear infinite;
}
.tb-spinnerSmall { width: 11px; height: 11px; border-width: 1.5px; }
@keyframes tb-spin { to { transform: rotate(360deg); } }

/* Header and toolbar */
.tb-header {
  flex: none;
  padding: calc(28px + var(--dsh-frame-top-clearance, 0px)) clamp(20px, 3.2vw, 40px) 0;
}
.tb-headingRow {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px 20px;
}
.tb-heading { min-width: 0; }
.tb-title {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--dsw-alias-label-primary);
}
.tb-subtitle {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 6px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.tb-subtitle svg { color: var(--dsw-alias-label-secondary); }
.tb-headerActions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
.tb-saveBadge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.tb-saveDot {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: var(--dsw-alias-state-success-primary);
}
.tb-save-local .tb-saveDot { background: var(--dsw-alias-state-warn-primary); }
.tb-saveAction {
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, border-color 0.16s ease;
}
.tb-saveAction:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-save-saving { color: var(--dsw-alias-label-secondary); }
.tb-save-saving .tb-spinnerSmall { border-top-color: var(--dsw-alias-state-business-primary); }
.tb-save-error {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 18%, transparent);
}
.tb-save-error .tb-saveDot { background: var(--dsw-alias-state-error-primary); }
.tb-saveRetry {
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
  white-space: nowrap;
}
.tb-saveRetry:hover { color: var(--dsw-alias-label-primary); }

.tb-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 36px;
  padding: 0 16px;
  border: 1px solid transparent;
  border-radius: 10px;
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  letter-spacing: 0.01em;
  white-space: nowrap;
  user-select: none;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease, transform 0.12s ease;
}
.tb-btn:active { transform: translateY(1px); }
.tb-btn svg { display: block; flex: none; }
.tb-btnPrimary {
  color: var(--dsw-alias-label-primary-foreground);
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 88%, var(--dsw-alias-label-primary));
  border-color: color-mix(in srgb, var(--dsw-alias-button-info-fill) 55%, transparent);
  box-shadow: 0 2px 8px color-mix(in srgb, var(--dsw-alias-button-info-fill) 28%, transparent);
}
.tb-btnPrimary:hover {
  color: var(--dsw-alias-label-primary-foreground);
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 78%, var(--dsw-alias-label-primary));
  box-shadow: 0 4px 12px color-mix(in srgb, var(--dsw-alias-button-info-fill) 36%, transparent);
}
.tb-btnPrimary:active {
  color: var(--dsw-alias-label-primary-foreground);
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 70%, var(--dsw-alias-label-primary));
  box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-button-info-fill) 28%, transparent);
}
.tb-btnSecondary {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
}
.tb-btnSecondary:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent);
}
.tb-btnSecondary:active { background: var(--dsw-alias-interactive-bg-active); }
.tb-btnDanger {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, transparent);
}
.tb-btnDanger svg { color: var(--dsw-alias-state-error-primary); }
.tb-btnDanger:hover {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 22%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 48%, transparent);
}
.tb-btnDanger:active { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent); }
.tb-newTaskBtn { height: 36px; padding: 0 16px; }

.tb-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
  padding: 18px 0 18px;
}
.tb-search {
  display: flex;
  align-items: center;
  gap: 7px;
  width: clamp(220px, 30vw, 328px);
  max-width: 100%;
  height: 36px;
  padding: 0 8px 0 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 86%, transparent);
  color: var(--dsw-alias-label-secondary);
  transition: border-color 0.16s ease, background-color 0.16s ease;
}
.tb-search:focus-within {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
}
.tb-searchIcon { color: var(--dsw-alias-label-secondary); pointer-events: none; }
.tb-searchInput {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}
.tb-searchInput::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.82; }
.tb-searchInput:focus-visible { outline: none; }
.tb-searchClear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.tb-searchClear:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.tb-searchClear:active { background: var(--dsw-alias-interactive-bg-active); }
.tb-searchNotes { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 12px; line-height: 18px; }
.tb-resultCount { color: var(--dsw-alias-label-secondary); }
.tb-dragPaused {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-state-idle-primary) 24%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.tb-progressBlock { flex: 1 1 220px; min-width: 190px; max-width: 360px; margin-left: auto; }
.tb-progressTop { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 6px; font-size: 12px; line-height: 18px; }
.tb-progressLabel { color: var(--dsw-alias-label-secondary); white-space: nowrap; }
.tb-progressCount { color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; white-space: nowrap; }
.tb-progressTrack {
  width: 100%;
  height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
}
.tb-progressFill {
  height: 100%;
  min-width: 0;
  border-radius: 999px;
  background: var(--dsw-alias-state-success-primary);
  transition: width 0.28s ease;
}
.tb-statChips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.tb-statChip {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}
.tb-statOverdue { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 17%, transparent); }
.tb-statToday { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 18%, transparent); }

/* Board */
.tb-boardScroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 0 clamp(20px, 3.2vw, 40px) 28px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent) transparent;
}
.tb-board {
  display: grid;
  grid-template-columns: repeat(3, minmax(272px, 1fr));
  gap: 16px;
  align-items: stretch;
  min-width: 850px;
  min-height: 100%;
}
.tb-column {
  --tb-accent: var(--dsw-alias-button-info-fill);
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  padding: 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 16px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, var(--dsw-alias-bg-base));
  transition: border-color 0.16s ease, background-color 0.16s ease;
}
.tb-columnDrop {
  border-color: color-mix(in srgb, var(--tb-accent) 70%, transparent);
  background: color-mix(in srgb, var(--tb-accent) 6%, var(--dsw-alias-bg-base));
}
.tb-colHeader { display: flex; align-items: center; gap: 8px; min-height: 30px; padding: 0 2px 11px 4px; }
.tb-colDot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: var(--tb-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--tb-accent) 16%, transparent);
}
.tb-colTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.tb-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
.tb-colSpacer { flex: 1; }
.tb-iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease;
}
.tb-iconBtn:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.tb-iconBtn:active { background: var(--dsw-alias-interactive-bg-active); }
.tb-colAdd {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--tb-accent) 14%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-colAdd:hover {
  background: color-mix(in srgb, var(--tb-accent) 24%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-colAdd:active { background: color-mix(in srgb, var(--tb-accent) 32%, transparent); }
.tb-archiveAllBtn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-success-primary) 38%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.tb-archiveAllBtn:hover {
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 20%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 58%, transparent);
}

.tb-cards {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-height: 116px;
  padding: 2px;
  border-radius: 12px;
  transition: background-color 0.16s ease, box-shadow 0.16s ease;
}
.tb-cardsDrop {
  background: color-mix(in srgb, var(--tb-accent) 5%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tb-accent) 24%, transparent);
}
.tb-dropLine {
  position: absolute;
  left: 5px;
  right: 5px;
  height: 3px;
  border-radius: 999px;
  background: var(--tb-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--tb-accent) 14%, transparent);
  pointer-events: none;
  z-index: 2;
}
.tb-emptyCol {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 126px;
  padding: 22px 16px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 12px;
  color: var(--dsw-alias-label-secondary);
  text-align: center;
  user-select: none;
}
.tb-emptyIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.tb-emptyText { margin: 0; max-width: 200px; font-size: 12.5px; line-height: 19px; }
.tb-emptyColDrop {
  border-color: color-mix(in srgb, var(--tb-accent) 70%, transparent);
  background: color-mix(in srgb, var(--tb-accent) 6%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-emptyColDrop .tb-emptyIcon { background: color-mix(in srgb, var(--tb-accent) 16%, transparent); color: var(--dsw-alias-label-primary); }

/* Cards */
.tb-card {
  position: relative;
  flex: none;
  min-width: 0;
  padding: 12px 10px 9px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  cursor: grab;
  user-select: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, opacity 0.16s ease, transform 0.16s ease;
}
.tb-card:active { cursor: grabbing; }
.tb-card:hover {
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent);
}
.tb-card:not(.tb-cardStatic):hover {
  box-shadow: 0 3px 10px color-mix(in srgb, var(--dsw-alias-label-secondary) 24%, transparent);
}
/* Pointer focus is intentionally explicit: clicking a card keeps a strong
   blue ring, tinted surface and lift so Alt+arrow movement has a clear target. */
.tb-page .tb-card:focus {
  border-color: var(--dsw-alias-state-business-primary);
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: 2px;
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 8%, var(--dsw-alias-bg-layer-1));
  box-shadow:
    0 0 0 4px color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent),
    0 4px 14px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent);
}
.tb-cardDragging { opacity: 0.38; transform: none !important; box-shadow: none !important; }
.tb-cardStatic { cursor: default; }
.tb-cardStatic:active { cursor: default; }
.tb-cardStatic .tb-grip { display: none; }
.tb-cardTop { display: flex; align-items: flex-start; gap: 9px; min-width: 0; }
.tb-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  flex: none;
  margin-top: 2px;
  padding: 0;
  border: 1.5px solid var(--dsw-alias-label-secondary);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-bg-base);
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease;
}
.tb-check:hover {
  border-color: var(--dsw-alias-state-success-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent);
}
.tb-checkDone {
  border-color: var(--dsw-alias-state-success-primary);
  background: var(--dsw-alias-state-success-primary);
  color: var(--dsw-alias-label-primary);
}
.tb-checkDone:hover { background: var(--dsw-alias-state-success-primary); filter: brightness(1.06); }
body[data-ds-dark-theme] .tb-checkDone { color: var(--dsw-alias-bg-base); }
.tb-cardBody { flex: 1; min-width: 0; }
.tb-cardTitle {
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.tb-cardDone .tb-cardTitle {
  color: var(--dsw-alias-label-secondary);
  text-decoration: line-through;
  text-decoration-color: color-mix(in srgb, var(--dsw-alias-label-secondary) 65%, transparent);
}
.tb-cardNotes {
  display: -webkit-box;
  margin: 5px 0 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 19px;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.tb-cardMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 9px; }
.tb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}
.tb-chipPriority-high { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 22%, transparent); }
.tb-chipPriority-medium { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 20%, transparent); }
.tb-chipPriority-low { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.tb-chipDue-normal { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.tb-chipDue-today { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 16%, transparent); }
.tb-chipDue-soon { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 20%, transparent); }
.tb-chipDue-overdue { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 20%, transparent); }
.tb-cardDone .tb-chip { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.tb-cardActions { display: flex; align-items: center; gap: 1px; flex: none; margin: -3px -3px 0 0; opacity: 0.85; transition: opacity 0.14s ease; }
.tb-card:hover .tb-cardActions, .tb-card:focus-within .tb-cardActions { opacity: 1; }
.tb-grip { display: inline-flex; align-items: center; justify-content: center; width: 18px; color: var(--dsw-alias-label-secondary); cursor: grab; }
.tb-cardAction { width: 25px; height: 25px; border-radius: 7px; }
.tb-iconBtnDanger:hover { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }

/* Modal editor and confirmation */
.tb-modalRoot {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 20px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base) 32%, transparent);
  -webkit-backdrop-filter: blur(2px) brightness(0.74);
  backdrop-filter: blur(2px) brightness(0.74);
  animation: tb-fade-in 0.16s ease-out;
}
@keyframes tb-fade-in { from { opacity: 0; } to { opacity: 1; } }
.tb-dialog {
  width: min(460px, 100%);
  max-height: 100%;
  overflow: auto;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 16px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 20px 52px color-mix(in srgb, var(--dsw-alias-state-idle-primary) 42%, transparent);
  animation: tb-dialog-in 0.18s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@keyframes tb-dialog-in { from { opacity: 0; transform: translateY(6px) scale(0.985); } to { opacity: 1; transform: none; } }
.tb-dialog:focus { outline: none; }
.tb-dialogHeader { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 20px 18px 8px 24px; }
.tb-dialogTitle { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.tb-closeBtn { width: 30px; height: 30px; }
.tb-dialogBody { display: flex; flex-direction: column; gap: 16px; padding: 12px 24px 4px; }
.tb-dialogFooter { display: flex; justify-content: flex-end; gap: 8px; padding: 22px 24px 24px; }
.tb-form { display: flex; flex-direction: column; min-width: 0; }
.tb-field { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.tb-fieldTop { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.tb-fieldLabel { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; font-weight: 500; }
.tb-charCount { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; font-variant-numeric: tabular-nums; }
.tb-input {
  display: block;
  width: 100%;
  height: 38px;
  padding: 0 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 9px;
  outline: none;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
  transition: border-color 0.14s ease, box-shadow 0.14s ease;
}
.tb-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.78; }
.tb-input:hover { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 26%, transparent); }
.tb-input:focus { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.tb-input:focus-visible { outline: none; }
.tb-inputError { border-color: var(--dsw-alias-state-error-primary); }
.tb-inputError:focus { border-color: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-error-primary) 13%, transparent); }
.tb-textarea { height: auto; min-height: 84px; padding: 9px 11px; line-height: 21px; resize: vertical; }
.tb-fieldError { color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }
.tb-priorityGroup {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent);
}
.tb-priorityOption {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  height: 30px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12.5px;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease;
}
.tb-priorityOption:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.tb-priorityDot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.tb-priorityOption[data-priority="low"] .tb-priorityDot { background: var(--dsw-alias-label-secondary); }
.tb-priorityOption[data-priority="medium"] .tb-priorityDot { background: var(--dsw-alias-state-warn-primary); }
.tb-priorityOption[data-priority="high"] .tb-priorityDot { background: var(--dsw-alias-state-error-primary); }
.tb-priorityOptionActive {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent);
  box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-label-secondary) 22%, transparent);
}
.tb-fieldGrid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; align-items: start; }
.tb-dateInput { padding: 0 8px; }
.tb-dateQuick { display: flex; flex-wrap: wrap; gap: 5px; }
.tb-quickBtn {
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.tb-quickBtn:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-interactive-bg-hover); border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 20%, transparent); }
.tb-quickBtnActive {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 16%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-button-info-fill) 52%, transparent);
}
.tb-quickBtnActive:hover { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 22%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-button-info-fill) 58%, transparent); }
.tb-quickBtnClear:hover { color: var(--dsw-alias-label-primary); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 44%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent); }
.tb-select { padding: 0 8px; cursor: pointer; }
.tb-select option { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); }
.tb-confirmMessage { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13.5px; line-height: 22px; overflow-wrap: anywhere; }

/* Toast */
.tb-toast {
  position: absolute;
  left: 50%;
  bottom: 24px;
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(520px, calc(100% - 40px));
  padding: 9px 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 11px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-secondary) 24%, transparent);
  font-size: 13px;
  line-height: 20px;
  transform: translateX(-50%);
  animation: tb-toast-in 0.18s ease-out;
}
.tb-toast svg { color: var(--dsw-alias-state-success-primary); }
.tb-toast > span { min-width: 0; overflow-wrap: anywhere; }
.tb-toastError {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 38%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-2));
}
.tb-toastError svg { color: var(--dsw-alias-state-error-primary); }
@keyframes tb-toast-in { from { opacity: 0; transform: translate(-50%, 6px); } to { opacity: 1; transform: translate(-50%, 0); } }

/* View switcher */
.tb-viewBar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  padding-top: 16px;
}
.tb-viewTabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  max-width: 100%;
  padding: 3px;
  border-radius: 11px;
  background: var(--dsw-alias-interactive-bg-hover);
}
.tb-viewTab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
}
.tb-viewTab:hover {
  color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 55%, transparent);
}
.tb-viewTabActive {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 1px 3px color-mix(in srgb, var(--dsw-alias-label-secondary) 22%, transparent);
}
.tb-viewCount {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}
.tb-viewTabActive .tb-viewCount {
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 16%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-viewBody {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  padding: 16px clamp(20px, 3.2vw, 40px) 28px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary) 22%, transparent) transparent;
}

/* Gantt chart */
.tb-gantt {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.tb-ganttTop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}
.tb-ganttLegend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.tb-ganttLegendItem {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}
.tb-ganttLegendDot,
.tb-ganttDot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: var(--dsw-alias-label-secondary);
}
.tb-ganttLegendDot[data-column="todo"],
.tb-ganttDot[data-column="todo"] { background: var(--dsw-alias-button-info-fill); }
.tb-ganttLegendDot[data-column="doing"],
.tb-ganttDot[data-column="doing"] { background: var(--dsw-alias-state-warn-primary); }
.tb-ganttLegendDot[data-column="done"],
.tb-ganttDot[data-column="done"] { background: var(--dsw-alias-state-success-primary); }
.tb-ganttSummary {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}
.tb-ganttTop .tb-ganttTodayBtn {
  height: 32px;
  margin-left: auto;
  padding: 0 12px;
  border-radius: 9px;
  font-size: 12.5px;
}
.tb-ganttScroll {
  overflow-x: auto;
  overflow-y: hidden;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent) transparent;
}
.tb-ganttGrid {
  width: max-content;
  min-width: 100%;
}
.tb-ganttHeader,
.tb-ganttRow {
  display: flex;
  align-items: stretch;
  width: max-content;
  min-width: 100%;
}
.tb-ganttHeader {
  height: 54px;
  background: var(--dsw-alias-bg-layer-2);
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}
.tb-ganttRow {
  height: 48px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.tb-ganttRow:last-child { border-bottom: 0; }
.tb-ganttSticky {
  position: sticky;
  left: 0;
  z-index: 3;
  flex: none;
  width: 244px;
  border-right: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
}
.tb-ganttCorner {
  display: flex;
  align-items: center;
  height: 100%;
  padding: 0 14px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
}
.tb-ganttLabel {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 100%;
  padding: 0 12px;
  border-top: 0;
  border-bottom: 0;
  border-left: 0;
  color: var(--dsw-alias-label-primary);
  text-align: left;
  cursor: pointer;
  transition: background-color 0.14s ease;
}
.tb-ganttLabel:hover { background: var(--dsw-alias-interactive-bg-hover); }
.tb-ganttLabelText {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.tb-ganttLabelTitle {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tb-ganttLabelMeta {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}
.tb-ganttHeaderTrack {
  position: relative;
  flex: none;
  height: 100%;
  background: var(--dsw-alias-bg-layer-2);
}
.tb-ganttMonths {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 26px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.tb-ganttMonth {
  position: absolute;
  top: 0;
  height: 25px;
  overflow: hidden;
  padding-left: 8px;
  border-left: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 25px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tb-ganttDays {
  position: absolute;
  top: 26px;
  right: 0;
  bottom: 0;
  left: 0;
}
.tb-ganttDayLabel {
  position: absolute;
  bottom: 0;
  height: 27px;
  overflow: hidden;
  border-left: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 27px;
  text-align: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.tb-ganttTrack {
  position: relative;
  flex: none;
  height: 100%;
  background-image: repeating-linear-gradient(
    to right,
    color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent) 0,
    color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent) 1px,
    transparent 1px,
    transparent var(--tb-day-width)
  );
}
.tb-ganttTodayLine {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 1;
  width: 2px;
  transform: translateX(-50%);
  background: var(--dsw-alias-state-business-primary);
  opacity: 0.58;
  pointer-events: none;
}
.tb-ganttBar {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  height: 26px;
  margin: 0;
  padding: 0 8px;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: 7px;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  text-overflow: ellipsis;
  cursor: pointer;
  transform: translateY(-50%);
  transition: filter 0.14s ease, border-color 0.14s ease;
}
.tb-ganttBar:hover { filter: brightness(0.96); }
.tb-ganttBar-todo {
  border-color: color-mix(in srgb, var(--dsw-alias-button-info-fill) 48%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 22%, var(--dsw-alias-bg-layer-1));
  box-shadow: inset 3px 0 0 var(--dsw-alias-button-info-fill);
}
.tb-ganttBar-doing {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 52%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 24%, var(--dsw-alias-bg-layer-1));
  box-shadow: inset 3px 0 0 var(--dsw-alias-state-warn-primary);
}
.tb-ganttBar-done {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 46%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 20%, var(--dsw-alias-bg-layer-1));
  box-shadow: inset 3px 0 0 var(--dsw-alias-state-success-primary);
}
.tb-ganttBar-todo.tb-ganttBarMilestone { background: var(--dsw-alias-button-info-fill); }
.tb-ganttBar-doing.tb-ganttBarMilestone { background: var(--dsw-alias-state-warn-primary); }
.tb-ganttBar-done.tb-ganttBarMilestone { background: var(--dsw-alias-state-success-primary); }
.tb-ganttBarMilestone {
  padding: 0;
  border-color: transparent;
  border-radius: 999px;
  box-shadow: none;
}
.tb-ganttBarOverdue {
  border-color: var(--dsw-alias-state-error-primary);
  box-shadow: inset 3px 0 0 var(--dsw-alias-state-error-primary);
}
.tb-ganttBarMilestone.tb-ganttBarOverdue {
  border-color: var(--dsw-alias-state-error-primary);
  outline: 2px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 30%, transparent);
  outline-offset: 1px;
}
.tb-ganttEmpty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 220px;
  padding: 30px 20px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 14px;
  color: var(--dsw-alias-label-secondary);
  text-align: center;
}
.tb-ganttEmptyText {
  max-width: 430px;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.tb-ganttUnscheduled {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 14px;
}
.tb-ganttUnschedHeader {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
}
.tb-ganttUnschedTitle {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  font-weight: 500;
}
.tb-ganttUnschedHint {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.tb-ganttUnschedList {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tb-ganttUnschedChip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: min(100%, 320px);
  height: 30px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 9px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  line-height: 18px;
  cursor: pointer;
  transition: border-color 0.14s ease, background-color 0.14s ease;
}
.tb-ganttUnschedChip:hover {
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent);
  background: var(--dsw-alias-interactive-bg-hover);
}
.tb-ganttUnschedChipText {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tb-ganttUnschedState {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}

/* Archive view */
.tb-archive {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.tb-archiveToolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
}
.tb-archiveSearch {
  flex: 1 1 260px;
  width: clamp(240px, 42vw, 480px);
  max-width: 520px;
}
.tb-archiveToolbarEnd {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 12px;
}
.tb-archiveCount {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.tb-archiveSortBtn {
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 500;
}
.tb-archiveHint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 19px;
}
.tb-archiveHint svg { flex: none; margin-top: 3px; }
.tb-archiveList {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
}
.tb-archiveItem {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 18px;
  padding: 16px 18px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-1);
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.tb-archiveItem:hover {
  border-color: var(--dsw-alias-border-l2);
  box-shadow: 0 2px 8px color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent);
}
.tb-archiveMain {
  display: flex;
  flex: 1 1 300px;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.tb-archiveHeading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.tb-archiveDoneMark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  flex: none;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent);
  color: var(--dsw-alias-label-primary);
}
.tb-archiveTitle {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.tb-archiveNotes {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.tb-archiveMetaRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 14px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.tb-archiveMeta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  flex-wrap: wrap;
}
.tb-archiveCompletedAt {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.tb-archiveRecordedAt { opacity: 0.88; }
.tb-archiveActions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.tb-archiveActions .tb-btn {
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  border-radius: 9px;
  font-size: 12.5px;
}
.tb-archiveEmpty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 260px;
  padding: 28px 20px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 16px;
  text-align: center;
}
.tb-archiveEmptyIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  margin-bottom: 4px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-button-info-fill) 10%, transparent);
  color: var(--dsw-alias-label-secondary);
}
.tb-archiveEmptyTitle {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 22px;
  font-weight: 500;
}
.tb-archiveEmptyHint {
  max-width: 400px;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.tb-archiveEmptyActions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 8px;
}
.tb-fieldWide { grid-column: 1 / -1; }
.tb-fieldError { margin: 0; }

@media (max-width: 720px) {
  .tb-header { padding-top: calc(22px + var(--dsh-frame-top-clearance, 0px)); }
  .tb-toolbar { padding-top: 14px; padding-bottom: 14px; }
  .tb-search { width: 100%; flex: 1 1 220px; }
  .tb-progressBlock { max-width: none; }
  .tb-fieldGrid { grid-template-columns: minmax(0, 1fr); }
  .tb-fieldWide { grid-column: auto; }
  .tb-viewTabs { width: 100%; }
  .tb-viewTab { flex: 1; padding: 0 7px; }
  .tb-viewBody { padding: 12px 20px 24px; }
  .tb-ganttTop .tb-ganttTodayBtn { margin-left: 0; }
  .tb-ganttSticky { width: 166px; }
  .tb-ganttLabel { gap: 6px; padding: 0 9px; }
  .tb-ganttLabelMeta { font-size: 10px; }
  .tb-ganttCorner { padding: 0 10px; }
  .tb-archiveSearch { width: 100%; max-width: none; flex-basis: 100%; }
  .tb-archiveItem { padding: 14px; }
  .tb-archiveActions { width: 100%; }
  .tb-archiveActions .tb-btn { flex: 1; }
  .tb-archiveSortBtn { font-size: 11.5px; }
}
@media (hover: none) {
  .tb-cardActions { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .tb-page *, .tb-page *::before, .tb-page *::after { animation: none !important; transition: none !important; }
}
`

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: DICTIONARY.zh, en: DICTIONARY.en }), 'dsh-task-board: dictionaries')
        const translate = ctx.locale.bind(NS)
        const getLocaleTag = () => ctx.locale.getSnapshot().active
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ translate, getLocaleTag }),
        }, TaskBoardPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: () => translate('sidebarLabel'),
        }, TaskBoardIcon))
      },
    }
  },
})
