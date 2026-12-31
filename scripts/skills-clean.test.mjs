import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { checkPath, digest, readFiles, skillIssue } from './skill-files.mjs'

const { skills, overlaps } = JSON.parse(fs.readFileSync('tooling/skills-registry.json'))
const entries = Object.entries(skills)
const roots = { project: '.agents/skills', guide: 'game-studio' }
const tracked = execFileSync('git', ['ls-files', '-z', '--', ...Object.values(roots)], { encoding: 'utf8' })
  .split('\0').filter(Boolean)

function checkSkill(id, code, check) {
  try {
    check()
  } catch (error) {
    skillIssue(id, code)
    throw error
  }
}

function validateRegistry() {
  assert.ok(entries.length, 'Empty registry')
  const expected = []
  const sources = new Set()
  for (const [id, s] of entries) checkSkill(id, 'registry', () => {
    assert.match(id, /^[a-z0-9][a-z0-9-]*$/)
    checkPath(id)
    assert.ok(['project', 'guide', 'template', 'github', 'personal', 'manual'].includes(s.kind), id)
    for (const field of ['category', 'use']) assert.ok(s[field]?.trim(), id + ': ' + field)
    if (roots[s.kind]) {
      const path = roots[s.kind] + '/' + id + '/SKILL.md'
      expected.push(path)
      assert.ok(tracked.includes(path), path)
    }
    else assert.match(s.sha256, /^[a-f0-9]{64}$/, id)
    if (['github', 'personal'].includes(s.kind)) {
      assert.match(s.repo, /^[\w-]+\/[\w.-]+$/, id)
      assert.match(s.rev, /^[a-f0-9]{40}$/, id)
      assert.equal(typeof s.path, 'string', id)
      if (s.path) checkPath(s.path)
      const source = s.repo.toLowerCase() + '/' + s.path
      assert.ok(!sources.has(source), 'Duplicate source: ' + source)
      sources.add(source)
      for (const path of s.exclude ?? []) checkPath(path)
    }
  })
  assert.deepEqual(tracked.filter(f => /^(?:\.agents\/skills|game-studio)\/[^/]+\/SKILL\.md$/.test(f)).sort(), expected.sort())
  // The Forge tools call sibling scripts and share vendored modules.
  const forge = ['generate2dsprite', 'generate2dmedia', 'generate2dmap', 'video2dsprite', 'codeart2d']
  for (const id of forge) checkSkill(id, 'forge', () => {
    assert.equal(skills[id]?.kind, 'github', id)
    assert.equal(skills[id].repo, '0x0funky/agent-sprite-forge', id)
    assert.equal(skills[id].path, 'skills/' + id, id)
    assert.equal(skills[id].rev, skills.generate2dsprite.rev, id)
  })
  for (const group of overlaps) {
    assert.ok(group.length >= 2 && new Set(group).size === group.length, JSON.stringify(group))
    for (const id of group) checkSkill(id, 'registry', () => assert.ok(Object.hasOwn(skills, id), 'Unknown overlap: ' + id))
  }
}

test('registry matches Git and all automatic skills install from scratch', t => {
  validateRegistry()
  const cwd = fs.mkdtempSync(join(tmpdir(), 'kampai-clean-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const home = join(cwd, 'codex')
  const project = join(cwd, roots.project)
  const personal = join(home, 'skills')
  // Only project sources tracked by Git enter the fixture. Never copy local installations.
  for (const file of [...tracked, 'tooling/skills-registry.json', 'tooling/compact-layout.md']) {
    const dest = join(cwd, file)
    fs.mkdirSync(dirname(dest), { recursive: true })
    fs.copyFileSync(file, dest)
  }
  const sync = (...args) => execFileSync(process.execPath, [resolve('scripts/skills.mjs'), 'sync', ...args], {
    cwd, env: { ...process.env, CODEX_HOME: home }, stdio: 'inherit',
  })
  const required = entries.filter(([, s]) => !['personal', 'manual'].includes(s.kind))
  const optional = entries.filter(([, s]) => s.kind === 'personal')
  const manual = entries.filter(([, s]) => s.kind === 'manual')
  const snapshot = () => [project, personal, join(cwd, roots.guide)].map(dir =>
    fs.existsSync(dir) ? digest(readFiles(dir)) : null)
  for (const [id, s] of required) {
    if (!roots[s.kind]) assert.ok(!fs.existsSync(join(project, id)), 'Not clean: ' + id)
  }
  sync()
  assert.ok(!fs.existsSync(personal), 'Default sync touched personal skills')
  sync('--personal')
  const hashes = new Map()
  for (const [id, s] of [...required, ...optional]) {
    const dir = s.kind === 'personal' ? personal : s.kind === 'guide' ? join(cwd, roots.guide) : project
    const files = readFiles(join(dir, id))
    const doc = files.get('SKILL.md')?.toString().replaceAll('\r\n', '\n')
    const header = doc?.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)?.[1]
    checkSkill(id, 'metadata', () => assert.ok(header && /^name:[ \t]*\S/m.test(header) && /^description:[ \t]*\S/m.test(header), 'Invalid metadata: ' + id))
    const hash = digest(files)
    if (s.sha256) checkSkill(id, 'hash', () => assert.equal(hash, s.sha256, id))
    checkSkill(id, 'duplicate', () => assert.ok(!hashes.has(hash), 'Duplicate content: ' + id + ' / ' + hashes.get(hash)))
    hashes.set(hash, id)
  }
  for (const [id] of manual) assert.ok(!fs.existsSync(join(personal, id)), id)
  const before = snapshot()
  sync('--personal')
  assert.deepEqual(snapshot(), before, 'Repeat sync changed installed files')
  t.diagnostic('Required: ' + required.length + ', personal: ' + optional.length + ', manual (metadata only): ' + manual.length)
})
