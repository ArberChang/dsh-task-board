import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const readText = relativePath => readFileSync(join(root, relativePath), 'utf8')
const packageJson = JSON.parse(readText('package.json'))

test('package metadata is publish-ready and matches the repository and license', () => {
  assert.equal(packageJson.name, '@chang904105072/dsh-task-board')
  assert.equal(packageJson.private, undefined, 'a publishable package must not be private')
  assert.match(packageJson.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/)
  assert.equal(packageJson.version, '1.2.1')
  assert.equal(packageJson.license, 'MIT')
  assert.equal(packageJson.author, 'ArberChang')
  assert.equal(packageJson.repository?.type, 'git')
  assert.equal(packageJson.repository?.url, 'git+https://github.com/ArberChang/dsh-task-board.git')
  assert.equal(packageJson.homepage, 'https://github.com/ArberChang/dsh-task-board#readme')
  assert.equal(packageJson.bugs?.url, 'https://github.com/ArberChang/dsh-task-board/issues')
  assert.equal(packageJson.publishConfig?.access, 'public')
  assert.ok(packageJson.description.length > 80 && packageJson.description.endsWith('.'))
  assert.ok(packageJson.description.startsWith('Ultimate customization, keeping the core task to-do board.'))
  for (const keyword of ['dsh-plugin', 'deepseek-harness', 'kanban', 'gantt', 'archive']) {
    assert.ok(packageJson.keywords.includes(keyword), `missing keyword ${keyword}`)
  }
  assert.equal(packageJson.engines.dsh, '>=0.1.7-rc.2')
  assert.equal(packageJson.engines.dsh.includes('<'), false, 'no upper bound: future DSH releases stay in range')
  assert.equal(packageJson.dependencies, undefined, 'the plugin has no third-party runtime dependencies')
  assert.equal(packageJson.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(packageJson.dsh.client.platform, 'web')
  assert.equal(readText('cordis.patch.yml'), "- insert:\n    - id: dsh-task-board\n      name: '@chang904105072/dsh-task-board'\n".replace(/\n$/, '') + '\n')
  for (const exported of ['.', './client', './locale/*.json', './icon']) {
    assert.ok(packageJson.exports[exported], `missing export ${exported}`)
  }
  for (const file of ['index.js', 'lib', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg', 'assets', 'screenshots.json', 'README*.md', 'LICENSE', 'CHANGELOG.md']) {
    assert.ok(packageJson.files.includes(file), `files whitelist should include ${file}`)
  }
  for (const excluded of ['tests', 'publish', 'node_modules']) {
    assert.equal(packageJson.files.includes(excluded), false, `files whitelist should exclude ${excluded}`)
  }
  assert.equal(packageJson.scripts.prepublishOnly, 'npm test')
  const license = readText('LICENSE')
  assert.ok(license.startsWith('MIT License\n'))
  assert.match(license, /Copyright \(c\) 2026 ArberChang/)
  assert.ok(license.includes('Permission is hereby granted'))
  assert.equal(existsSync(join(root, '.gitignore')), true)
  assert.match(readText('.gitignore'), /node_modules\/[\s\S]*\*\.tgz/)
  const changelog = readText('CHANGELOG.md')
  assert.ok(changelog.includes(`## [${packageJson.version}]`), 'CHANGELOG must contain the current package version')
  assert.ok(changelog.includes('## [1.2.0]'), 'CHANGELOG must retain the 1.2.0 release')
  assert.ok(changelog.includes('## [1.1.3]'), 'CHANGELOG must retain the 1.1.3 release')
  assert.ok(changelog.includes('## [1.1.2]'), 'CHANGELOG must retain the badge-layout release')
  assert.ok(changelog.includes('## [1.1.1]'), 'CHANGELOG must retain the sidebar-fix release')
  assert.ok(changelog.includes('## [1.1.0]'), 'CHANGELOG must retain the initial 1.1 line')
  assert.ok(readText('README.md').includes(`dsh plugin add ${packageJson.name}@${packageJson.version}`))
  assert.ok(readText('README.en.md').includes(`dsh plugin add ${packageJson.name}@${packageJson.version}`))
})

test('screenshots manifest and README reference existing, valid PNG product screenshots', () => {
  const manifest = JSON.parse(readText('screenshots.json'))
  const screenshots = Array.isArray(manifest) ? manifest : manifest.screenshots
  assert.ok(Array.isArray(screenshots))
  assert.equal(screenshots.length, 3)
  assert.deepEqual(screenshots, [
    'assets/screenshots/board.png',
    'assets/screenshots/gantt.png',
    'assets/screenshots/archive.png',
  ])
  const readme = readText('README.md')
  const expectedDimensions = new Map([
    ['assets/screenshots/board.png', [2442, 1416]],
    ['assets/screenshots/gantt.png', [2416, 1302]],
    ['assets/screenshots/archive.png', [2386, 1008]],
  ])
  for (const relativePath of screenshots) {
    assert.equal(relativePath.startsWith('/'), false)
    assert.equal(relativePath.includes('..'), false)
    const absolute = resolve(root, relativePath)
    assert.ok(absolute.startsWith(root))
    assert.equal(existsSync(absolute), true, `missing screenshot ${relativePath}`)
    const bytes = readFileSync(absolute)
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], 'screenshot must be a PNG')
    assert.equal(bytes.readUInt32BE(8), 13)
    assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR')
    const width = bytes.readUInt32BE(16)
    const height = bytes.readUInt32BE(20)
    assert.deepEqual([width, height], expectedDimensions.get(relativePath))
    assert.ok(width > 2000 && height > 800, 'screenshot should show desktop product detail')
    assert.ok(bytes.length > 50_000 && bytes.length < 1_000_000, 'screenshot size should stay reasonable')
    assert.ok(readme.includes(`](${relativePath})`), `README should embed ${relativePath}`)
  }
  assert.ok(readme.indexOf('assets/screenshots/board.png') < readme.indexOf('assets/screenshots/gantt.png'))
  assert.ok(readme.indexOf('assets/screenshots/gantt.png') < readme.indexOf('assets/screenshots/archive.png'))
  assert.match(readme, /### 看板视图[\s\S]*!\[[^\]]+\]\(assets\/screenshots\/board\.png\)/)
  assert.match(readme, /### 甘特图视图[\s\S]*!\[[^\]]+\]\(assets\/screenshots\/gantt\.png\)/)
  assert.match(readme, /### 归档视图[\s\S]*!\[[^\]]+\]\(assets\/screenshots\/archive\.png\)/)
})

test('localized intros and the community catalog entry describe archive and Gantt accurately', () => {
  const zh = JSON.parse(readText('locale/zh.json')).meta
  const en = JSON.parse(readText('locale/en.json')).meta
  assert.equal(zh.title, '任务看板')
  assert.equal(en.title, 'Daily task board')
  assert.ok(zh.description.length > 150 && en.description.length > 250)
  for (const term of ['看板', '甘特图', '归档', '关键词', 'Alt']) {
    assert.ok(zh.description.includes(term), `Chinese description should mention ${term}`)
  }
  for (const term of ['Kanban', 'Gantt', 'Archive', 'keyword', 'Alt']) {
    assert.ok(en.description.includes(term), `English description should mention ${term}`)
  }
  assert.ok(en.description.includes('completion time'))
  assert.ok(en.description.includes('local DSH data directory'))
  assert.ok(zh.description.startsWith('极致的客制化，保留核心的任务待办看板。'))
  assert.ok(en.description.startsWith('Ultimate customization, keeping the core task to-do board.'))

  const entryPath = 'publish/ArberChang__dsh-task-board.yml'
  const entry = readText(entryPath)
  assert.ok(entry.includes('url: https://github.com/ArberChang/dsh-task-board'))
  assert.ok(entry.includes('name: ArberChang/dsh-task-board'))
  assert.ok(entry.includes('category: workflow'))
  assert.ok(entry.includes('  en: ') && entry.includes('  zh: '))
  assert.ok(entry.includes('Ultimate customization, keeping the core task to-do board.'))
  assert.ok(entry.includes('极致的客制化，保留核心的任务待办看板。'))
  assert.ok(!/^npm:/m.test(entry), 'npm mapping must be automatic, not hand-written')
  assert.ok(!/^\s*#/m.test(entry), 'catalog entries should not contain YAML comments')
  const enLine = entry.split('\n').find(line => line.trimStart().startsWith('en:'))
  assert.ok(enLine && enLine.trim().slice(3).trim().endsWith('.'), 'English description must end with a period')
  assert.equal(/^  en: .*: /m.test(entry), false, 'unquoted colon-space would break YAML')
  assert.ok(entryPath.endsWith('ArberChang__dsh-task-board.yml'))
  const readme = readText('README.md')
  assert.ok(readme.includes(entryPath))
  assert.ok(readme.includes('https://github.com/ArberChang/dsh-task-board'))
  assert.ok(readme.includes('npm publish --registry=https://registry.npmjs.org/'))
  assert.ok(readme.includes('data/plugins/ArberChang__dsh-task-board.yml'))
})

test('Chinese and English READMEs are complete, linked to each other, and share the screenshot set', () => {
  const zh = readText('README.md')
  const en = readText('README.en.md')
  assert.equal((zh.match(/^# /gm) || []).length, 1, 'Chinese README needs exactly one H1')
  assert.equal((en.match(/^# /gm) || []).length, 1, 'English README needs exactly one H1')
  assert.ok(zh.includes('# 任务看板 · Daily Task Board'))
  assert.ok(en.includes('# Daily Task Board'))
  assert.ok(zh.includes('简体中文 | [English](README.en.md)'))
  assert.ok(en.includes('[简体中文](README.md) | English'))
  assert.equal(zh.includes('\uFFFD'), false)
  assert.equal(en.includes('\uFFFD'), false)
  assert.ok(zh.includes('**极致的客制化，保留核心的任务待办看板**'))
  assert.ok(en.includes('**Ultimate customization, keeping the core task to-do board.**'))
  for (const readme of [zh, en]) {
    const badgeLine = readme.split('\n').find(line => line.includes('](assets/badges.svg)'))
    assert.ok(badgeLine, 'README must use the single-row vector badge strip')
    assert.equal(badgeLine.includes('img.shields.io'), false, 'separate remote badge images stack vertically in DSH')
    assert.equal(readme.includes('img.shields.io'), false)
    for (const shot of ['board', 'gantt', 'archive']) {
      assert.ok(readme.includes(`(assets/screenshots/${shot}.png)`), `README must embed ${shot}.png`)
    }
  }
  const badges = readText('assets/badges.svg')
  assert.ok(badges.startsWith('<svg '))
  assert.ok(badges.includes('viewBox="0 0 552 20"'))
  assert.ok(badges.includes('clip-b4'))
  for (const label of ['DeepSeek Harness', 'plugin', 'License', 'MIT', 'DSH', '0.1.7+', 'PRs', 'welcome', 'Stars']) {
    assert.ok(badges.includes(label), `badge strip missing label ${label}`)
  }
  for (const section of ['## Highlights', '## Installation', '## Compatibility', '## Usage', '## Data and security', '## Repository layout']) {
    assert.ok(en.includes(section), `English README missing ${section}`)
  }
  for (const term of ['whole-card dragging', 'Gantt timeline', 'completion time', 'keyword search', 'Alt', 'MIT']) {
    assert.ok(en.includes(term), `English README should mention ${term}`)
  }
})
