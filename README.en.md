<div align="center">

# Daily Task Board

**Ultimate customization, keeping the core task to-do board.**

A local-first daily task manager plugin for DeepSeek Harness · Drag-and-drop Kanban · Gantt timeline · Permanent local archive

![DeepSeek Harness plugin, MIT License, DSH 0.1.7-rc.2 and later, PRs welcome, GitHub stars](assets/badges.svg)

[简体中文](README.md) | English

</div>

---

Daily Task Board is a **local-first** daily task management plugin for DeepSeek Harness. Open it from the DSH left sidebar and organize work across a three-column Kanban board: **To do**, **In progress**, and **Done**. Drag any card to reorder it or move it between columns, set a priority, start date, and due date, and follow completion progress and due-date reminders at a glance. Switch to the Gantt view to see every scheduled task on one timeline, with unscheduled work collected separately. Completed tasks can be archived into permanent local history, sorted by completion time, searched by multiple keywords, restored to To do, or deleted permanently.

The interface follows DSH light and dark themes and switches between Chinese and English. Everything is saved automatically on this device — no account, network connection, or extra service is required.

## Product screenshots

### Kanban view

Three workflow columns, whole-card dragging, completion progress, priorities, and date ranges in one view.

![Task board view: three columns with To do and In progress tasks, each card showing priority, start and due dates, and progress](assets/screenshots/board.png)

### Gantt view

Status-colored task bars, a today marker, month and day scales, and an unscheduled tray for reviewing the whole plan.

![Gantt view: three scheduled task bars on a timeline with a status legend, Today button, and an unscheduled task tray](assets/screenshots/gantt.png)

### Archive view

Completed tasks stay in permanent local history, sorted by completion time and searchable by title or notes, with restore and permanent-delete actions.

![Archive view: search field, completion-time sort button, and an archived task showing completion time, archive time, restore and permanent delete actions](assets/screenshots/archive.png)

> The screenshots are taken from the real running interface. Before making the repository public or submitting it to a plugin marketplace, confirm that the task names and notes shown in the screenshots can be disclosed.

## Highlights

| Capability | Details |
| --- | --- |
| Three-column board | To do, In progress, and Done; create, edit, delete, and search tasks with completion progress and due-date stats |
| Effortless dragging | Drag almost anywhere on a card; reorder within a column or move between columns with a themed insertion line |
| Clear focus | Clicking or tabbing to a card shows a thick blue ring, tinted surface, and subtle lift; move with `Alt + arrow keys` |
| Gantt timeline | Automatically builds a timeline from start and due dates; due-only tasks appear as milestones; add dates to unscheduled tasks from the tray |
| Permanent archive | Archive one Done card or all Done cards at once; records both completion time and archive time; restore or confirm before permanent deletion |
| Archive search | Sort by completion time newest or oldest first; search title and notes live, requiring all space-separated keywords |
| Local persistence | Atomic writes to the local DSH data directory, offline cache, conflict protection, and lossless migration from older data |
| Native DSH look | Follows DSH themes and locale, registers as a native sidebar entry and main panel, with no iframe or external resources |

## Installation

Once published to npm, install from the DSH plugin marketplace by searching for **Daily task board** / **Task board**, or use the DSH CLI:

```sh
dsh plugin add @chang904105072/dsh-task-board
```

pnpm does not automatically select versions published within the last 24 hours. To try a fresh release immediately, name the exact version:

```sh
dsh plugin add @chang904105072/dsh-task-board@1.2.1
```

## Compatibility

- `engines.dsh` in `package.json` is `>=0.1.7-rc.2`, with no upper bound. DSH validates it with `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`, so the range covers `0.1.7-rc.2` and every later stable or prerelease version, including `0.2.x`, `0.3.x`, `0.4.x` (including the current `0.4.0-rc.1`), and future `0.5+` and `1.0+` releases. Versions earlier than `0.1.7-rc.2` are outside the declared range.
- The plugin uses only stable public Host and Client extension points across releases: `ctx.webServer.register` (`prefix` routes), `ctx.effect`, `ctx.locale`, `ctx.slots.inject/register`, `sidebar.panellist`, `main`, and standard shared React modules. It does not depend on private internals, a duplicate React copy, or third-party runtime packages. On both React 18 and React 19 it uses only `createElement` and basic Hooks.
- Authentication adapts to the DSH release: on `0.2.3+`, WebServer's default `required` route authentication handles the request; on `0.1.7-rc.2` through `0.2.2`, which predate that default, the plugin first calls the legacy `ctx.connection.requestRejection({ headers })`. A rejected request never reads or writes board data.
- Version `1.2.0` was loaded in the running `0.4.0-rc.1` instance to check the sidebar entry and plugin detail; `1.1.0` completed installation, live reload, and UI verification on `0.3.0-rc.5`, and the earlier `1.0.0` ran on `0.3.0-rc.3` and `0.3.0-rc.4`. `1.1.1` restored the sidebar entry after the package rename, while `1.1.2` and `1.1.3` settled the plugin-detail badges on one line as the single vector strip in `assets/badges.svg`.
- Historical compatibility was checked item by item against the published package types and sources of `0.1.7-rc.2`, `0.2.0-rc.2`, `0.2.2-rc.5`, and `0.2.3-alpha.2`: `dsh.client`/`inject`, `sidebar.panellist`, `main`, `ctx.locale.register/bind/getSnapshot`, `ctx.slots.inject/register`, and all 16 theme variables used by the plugin are present with matching contracts. The `0.1.7`–`0.2.x` range is covered by static API review and the compatibility-layer tests, not by a full per-version UI regression; future versions after `0.4.0-rc.1` will likewise need re-verification if DSH actually changes one of those public contracts.
- The Host save API supports rolling upgrades: an older browser that sends only a `board` or a legacy v1 board without `archive` does not wipe stored archives. Unsynchronized drafts from the old `dsh-task-board.cache.v2` cache are read and upgraded instead of being discarded.

## Usage

### View switching

The page header offers three view tabs: **Board**, **Gantt**, and **Archive**. Click them or use the left and right arrow keys. The selected view is remembered in `localStorage` under `dsh-task-board.view.v1`.

### Board

- **Sidebar entry:** registers **Task board** / **任务看板** in DSH navigation with its own three-column icon and selected state.
- **Three workflow columns:** To do, In progress, and Done. A new board is empty; no sample tasks are inserted.
- **Create and edit:** click the blue **New task** button or the `+` on any column. Enter a title, optional notes, priority (None / Low / Medium / High), **start date**, due date, and target column. When both dates are set, the start date cannot be later than the due date. Start and due dates each offer Today, Tomorrow, and Clear shortcuts.
- **Card details:** priority and date range. With only a due date, cards show due today, due tomorrow, overdue, or the due date. With only a start date, cards show when the task starts.
- **Dragging:** press and drag almost anywhere on a card — title, notes, chips, blank space, or the grip. Hover and press cursors show the grab affordance. Checkbox, archive, edit, and delete buttons remain pure click targets: pressing on a button, or nudging the pointer from one, never starts a card drag.
  - Drag up or down within a column to reorder.
  - Drag to another column to change status. A themed overlay line marks the insertion point without affecting layout or hit testing, and the target column highlights.
  - Leaving the column removes the highlight and insertion line immediately; release outside the board to cancel.
- **Keyboard movement:** focus a card with Tab, hold `Alt`, then press `↑` / `↓` to reorder inside a column or `←` / `→` to move to an adjacent column. The new position is announced and focus follows the card. Dragging and keyboard movement pause while a board search is active.
- **Clear click focus:** clicking any non-button area of a card shows a thick blue outer ring, blue border, light blue surface, and subtle lift that stays until you click elsewhere. Keyboard focus uses the same clear treatment.
- **Complete and reopen:** click a card's checkbox to move it to the end of Done and record its completion time; click again to move it back to the end of To do and clear the completion time. Dragging or editing a task into Done records completion time; moving it out clears it.
- **Edit and delete:** every card has edit and delete buttons; deleting asks for confirmation first.
- **Board search and stats:** filter by title or notes live, case-insensitively. The header shows today's date; the toolbar shows completion progress, overdue unfinished tasks, and tasks due today.

### Archive

- **Entry points:**
  - the archive icon on each Done card archives that task;
  - the **Archive** button in the Done column header archives every completed task at once;
  - the **Archive N** view tab always shows the archive count and opens the full archive.
- **Only completed tasks are archived:** only cards in the Done column can be archived. Archiving is non-destructive and entries can be restored.
- **Sorted by completion time:** entering Done records `completedAt`; archiving keeps it and adds `archivedAt`. The archive is sorted by `completedAt` (falling back to `archivedAt` for legacy records without a completion time), newest first by default. The toolbar toggles between newest-first and oldest-first, always sorting by completion time.
- **Keyword search:** the archive search box matches titles and notes live and case-insensitively. Multiple space-separated keywords must all match. Clearing the search shows every archived task; when nothing matches, an explicit empty state offers a Clear search action.
- **Record details:** each archived entry shows title, priority, notes, completion time, planned start/due dates, and archive time.
- **Restore and delete permanently:**
  - **Restore to To do** moves the task to the end of To do, clears completion state and `archivedAt`, and keeps title, notes, priority, and dates. The archive entry is removed.
  - **Delete permanently** requires confirmation and then removes the record from local history irreversibly.
- **Permanent local storage:** the archive and board live in the same durable local file. They are unaffected by clearing browser storage, refreshing, restarting DSH, or updating the DSH application; archived records are removed only by explicit permanent deletion or manual removal of the data file. The old Clear button has been replaced by Archive, so completed tasks are not deleted implicitly.

### Gantt

- The legend shows To do (blue), In progress (amber), and Done (green), alongside the visible range and number of scheduled tasks. **Go to today** scrolls the timeline to today; entering the view also scrolls to today automatically.
- Range: from two days before the earlier of the earliest task start and today, to three days after the later of the latest task due date and today, displaying at least 14 days. Columns narrow after 45 and 110 days; beyond 730 days, date labels step every 30 days so long plans do not create excessive labels.
- **Bar rules:**
  - with start and due dates, a bar spans both dates inclusively;
  - with only a due date, a single-day **milestone** pill appears on the due date without inventing a start;
  - with only a start date, a single-day bar appears on the start date;
  - with no dates, the task joins the **Unscheduled tasks** tray below; click it to add dates in the editor, and it appears on the timeline immediately.
- The task label column stays pinned on the left while the timeline scrolls horizontally. Each label shows a status dot, title, status, and date range. Overdue unfinished tasks get a red border and an Overdue marker. Click any label, bar, or unscheduled chip to edit the task.
- Saving a new or edited task recalculates the Gantt immediately. A task created from the Gantt without dates lands in the unscheduled tray and receives focus. The Gantt shows active tasks (To do, In progress, Done); historical work remains in Archive.

## Data and security

- **Primary storage:** `${DSH_HOME:-~/.dsh}/task-board/board.json`. Directories and files use `0700` and `0600` permissions. Writes go to a temporary file in the same directory and are atomically renamed into place.
- **Document format:** current `schema: 2` contains `{ schema, revision, updatedAt, board, archive }`. `board` is v2; cards add `startDate` and `completedAt` (both nullable; `completedAt` is non-null only in Done). `archive` is an array of archived tasks carrying the task fields plus `archivedAt`.
- **Legacy migration:** `schema: 1` / `board.version: 1` files are upgraded in memory on read, preserving revision, tasks, order, and Done contents (legacy Done cards use their old `updatedAt` as `completedAt`; archive starts empty). The next save writes schema 2. Reading never rewrites the file.
- **Autosave:** every change saves immediately. The header shows Saving…, Saved automatically, Save failed · Retry, or Saved on this device. Click the local-save status to reconnect to the Host.
- **Browser mirror and recovery:** every change is mirrored to `localStorage` under `dsh-task-board.cache.v3` with `board`, `archive`, `dirty`, and `baseRevision`. `dirty=true` means local changes (including archive-only changes) have not been confirmed by the Host. On refresh or reconnect:
  - a local draft based on the current Host revision, or a completely empty Host (empty board and empty archive), is replayed and saved automatically;
  - when local and Host states have diverged and the Host has advanced, a non-dismissible **Unsynced local changes** recovery dialog lets the user restore the local changes or discard the draft. A local draft never silently overwrites a Host archive, even when the active board is empty;
  - the Host state replaces the cache directly only when the cache was already confirmed clean or already equals the Host.
- **Multi-window and rapid editing:** if new edits occur while a save request is in flight, they queue and retry against the revision returned by the server. On a 409 conflict from another window, newer queued edits are preserved and retried instead of discarded; without queued edits, the latest server board and archive are loaded with a conflict notice.
- **Validation and limits:** up to 500 active tasks and 10,000 archived tasks; titles up to 120 characters and notes up to 2,000; task IDs use safe characters and are globally unique across board and archive; task dates must be real calendar dates between 1970 and 2100; archive and completion timestamps must be valid. Host and Client share the same field whitelist and rules, and unknown fields are never stored.
- **Request and file sizes:** same-origin JSON endpoint `/dsh-task-board/api/board` (`GET` reads complete state; `PUT` submits `{ board, archive, revision }`). Request bodies are capped at 24 MiB and files at 48 MiB. Corrupt or unsupported files fail loudly and are never silently overwritten or reset to empty.
- Data stays on this device, is never written to session events, never sent to models, and needs no external network access; the route is governed by DSH's authenticated same-origin access. Today and date shortcuts follow the browser's local timezone.

## Publishing to the community plugin registry

This repository is ready for the [awesome-dsh-plugin contributing guide](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md):

- npm package: `@chang904105072/dsh-task-board` (scoped, MIT licensed, no install scripts or third-party runtime dependencies; the unscoped name `dsh-task-board` was rejected by npm as too similar to an existing package).
- GitHub repository: `https://github.com/ArberChang/dsh-task-board`; `repository` in `package.json` matches it.
- Product screenshots: `assets/screenshots/{board,gantt,archive}.png`, declared in the root `screenshots.json` for marketplace storefronts.
- Community catalog entry: `publish/ArberChang__dsh-task-board.yml`. For the awesome-dsh-plugin PR, copy this single file to `data/plugins/ArberChang__dsh-task-board.yml`; do not edit generated READMEs or hand-write an `npm:` key. The GitHub repository must be public, at least one day old, and carry the `dsh-plugin` topic.

Maintainer release commands:

```sh
git init -b main
git add .
git commit -m "feat: initial task board plugin"
gh repo create ArberChang/dsh-task-board --public --source=. --remote=origin --push
gh repo edit --add-topic dsh-plugin
npm test
npm pack --dry-run
npm login --registry=https://registry.npmjs.org/
npm publish --registry=https://registry.npmjs.org/
```

After publishing, verify with `npm view @chang904105072/dsh-task-board version dist.tarball --registry=https://registry.npmjs.org/`; a brand-new package may need a few minutes. Then fork awesome-dsh-plugin, add `data/plugins/ArberChang__dsh-task-board.yml` on a branch, and open the PR. The dsh-market app automatically reads the merged catalog; no PR against dsh-market is needed.

## Verification

```sh
cd dsh-task-board
npm test
```

- **39 built-in Node tests** cover storage schema v2, schema 1 migration, atomic writes, revision conflicts and concurrency, archive validation and cross-area unique IDs, archive preservation for older clients, corrupt-file protection, Host HTTP routing/new authentication defaults, and the legacy `connection.requestRejection` admission guard; client models (dates, completion time, archive, restore, sorting, multi-keyword search, filters, stats), Gantt model (range, milestones, unscheduled tasks, month spans across years, width thresholds), cache v3/v2 compatibility, recovery/reconnect decisions, 145 dictionary keys and placeholder parity in both languages, theme-token-only styling, visible button labels, whole-card dragging with button isolation and click-focus highlighting; publish metadata, the open-ended version range, screenshots, community entry, and localized intro consistency; plus Chinese/English README completeness, cross-links, and shared screenshot checks.
- Schema 1 → 2 migration was verified on a copy of live DSH task data: the one To do task was preserved and the source file stayed untouched.
- On the running `0.3.0-rc.5` instance, real UI operations verified opening the board, creating a task with priority and start/due dates, switching to Gantt to inspect bars and the unscheduled tray, completing a task, single-card archiving, archive counts, matching and empty archive searches, restoring to To do, the delete confirmation, and cleanup of temporary test tasks. The user's original task stayed intact and archive count returned to zero. The empty-state copy for a stale search after the archive became empty was also fixed from this check. Later whole-card dragging and click-focus improvements passed automated contract checks and were applied; a final visual/hand-feel check was not possible because the macOS session was locked at that time.
- The running `0.4.0-rc.1` instance confirmed plugin loading in client slots, the sidebar entry, and readable plugin detail. The `0.1.7-rc.2` through `0.2.x` compatibility is based on published package-interface review rather than full per-version UI regression; see Compatibility.

## Repository layout

| Path | Purpose |
| --- | --- |
| `package.json` | npm metadata, `engines.dsh`, `dsh.bundle`/`dsh.client`, exports, and publish whitelist |
| `README.md`, `README.en.md` | Complete Simplified Chinese and English documentation with centered hero, badges, and language switch |
| `CHANGELOG.md` | Semantic-version release notes for features and fixes |
| `cordis.patch.yml` | Inserts the `dsh-task-board` Host row |
| `index.js` | Host entry: authenticated `/dsh-task-board/api` prefix route for `{ board, archive }` |
| `lib/board-store.js` | schema 1/2 validation and migration, archive normalization, atomic JSON storage, limits |
| `client.js` | Browser module: three views, task editor, confirm dialogs, whole-card dragging and focus, Gantt model/rendering, archive view, save/conflict/recovery queue, scoped styles |
| `locale/en.json`, `locale/zh.json` | English and Simplified Chinese marketplace titles and descriptions |
| `icon.svg` | Original 36×36 three-column board icon |
| `assets/screenshots/` | Product screenshots: board, Gantt, archive |
| `assets/badges.svg` | Single-row vector strip of the five product badges, so the DSH plugin detail never wraps them |
| `screenshots.json` | Marketplace screenshot declaration |
| `LICENSE` | MIT license |
| `publish/ArberChang__dsh-task-board.yml` | Catalog entry ready for awesome-dsh-plugin |
| `.gitignore` | Ignores dependencies, pack artifacts, OS files, and coverage |
| `tests/board-store.test.js` | Storage, migration, legacy API compatibility, archive and conflict tests |
| `tests/client-model.test.js` | Client models, archive search/sort, Gantt model, cache/recovery, dictionary/style/registration tests |
| `tests/host-api.test.js` | HTTP route, validation, archive persistence, conflicts, legacy auth guard, and rolling-upgrade tests |
| `tests/package-metadata.test.js` | Publish metadata, license, screenshots, localized intro, and catalog entry checks |
