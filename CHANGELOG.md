# Changelog

All notable changes to this project are documented here. Versions follow [Semantic Versioning](https://semver.org/), and this project uses the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) structure.

## [1.1.3] - 2026-12-24

### Fixed

- Replace the five separate README badge images with one self-contained vector strip, `assets/badges.svg`, so all badges always render on a single row in the DSH plugin detail pane instead of stacking as block-level images.

## [1.1.2] - 2026-12-24

### Fixed

- Render the README badges as bare images instead of linked images (superseded by the single vector strip in 1.1.3, because separate images still stack in DSH's detail view).

## [1.1.1] - 2026-12-24

### Fixed

- Match the browser client module id to the public package name `dsh-task-board`, restoring the left-sidebar entry after the package rename.
- Keep all README badges on one physical line (superseded by the bare-image fix in 1.1.2 for DSH's linked-image layout).

### Changed

- Refined the product selling point across both READMEs, npm metadata, plugin-manager descriptions, and the community catalog entry: **极致的客制化，保留核心的任务待办看板** / **Ultimate customization, keeping the core task to-do board.**
- Restyled the READMEs with centered titles, product badges, and a Chinese/English language switch, and added the complete English README.
- Added product screenshots, the screenshot manifest, MIT license, publishing metadata, and the awesome-dsh-plugin catalog entry.
- Added publish-readiness, README, and version consistency checks to the automated test suite.

## [1.1.0] - 2026-12-24

### Added

- Three-column task board (To do, In progress, Done) with create, edit, delete, search, priorities, start/due dates, completion progress, and due-date statistics.
- Whole-card drag-and-drop with button isolation, Alt + arrow-key movement, and clear click/keyboard focus highlighting.
- Gantt timeline with status colors, today marker, date range, milestones for due-only tasks, and an unscheduled-task tray.
- Permanent local archive with completion-time sorting, multi-keyword title/notes search, restore to To do, and confirmed permanent deletion.
- Local-first persistence with atomic writes, offline cache, conflict and reconnect recovery, bounded validation, and lossless schema 1 to schema 2 migration.
- Native DSH sidebar entry, light/dark theme tokens, and Simplified Chinese/English interface copy.
