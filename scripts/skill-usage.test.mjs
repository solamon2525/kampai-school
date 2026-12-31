import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { indexUsage, resolveUsage } from '../src/components/admin/system/skillUsage.ts'

test('record only the latest release and keep historical notes unchanged', t => {
  const cwd = fs.mkdtempSync(join(tmpdir(), 'usage-test-'))
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }))
  const dir = join(cwd, 'src/components/admin/system')
  fs.mkdirSync(dir, { recursive: true })
  fs.mkdirSync(join(cwd, 'tooling'))
  fs.copyFileSync('tooling/skills-registry.json', join(cwd, 'tooling/skills-registry.json'))
  const file = join(dir, 'SystemOverview.tsx')
  fs.writeFileSync(file, "const versionHistory = [{version:'v2'}, {version:'v1'}]")
  const run = (...args) => spawnSync(process.execPath, [resolve('scripts/record-skills.mjs'), ...args], { cwd }).status
  assert.equal(run('v2', 'compact-layout'), 0)
  const saved = fs.readFileSync(file, 'utf8')
  assert.match(saved, /skills: \["compact-layout"\]/)
  assert.equal(run('v2', 'compact-layout'), 0)
  assert.equal(run('v1', 'compact-layout'), 1)
  assert.equal(run('v2', 'not-registered'), 1)
  assert.equal(run('v2', '--none'), 1)
  assert.equal(fs.readFileSync(file, 'utf8'), saved)
})

test('count each skill once per release and separate unknown from none', () => {
  const usage = indexUsage([
    { version: 'v3', skills: ['game-feel','game-feel','compact-layout'], items: [] },
    { version: 'v2', skills: [], items: ['ใช้สกิล `game-feel`'] },
    { version: 'v1', items: ['ติดตั้ง game-feel', 'เลือกสกิล `game-feel`', 'เพิ่ม Skill Tree'] },
  ])
  assert.equal(usage.recorded, 2)
  assert.equal(usage.bySkill.get('game-feel').length, 1)
  assert.equal(usage.bySkill.get('compact-layout')[0].index, 0)
  assert.equal(usage.releases[2].source, 'ไม่มีบันทึก')
})

test('explicit legacy attribution includes unregistered skills without counting mentions', () => {
  const record = resolveUsage({items: [
    'ประยุกต์สกิล `level-atmosphere`', 'นำสกิล `generate2dsprite`',
    'ออกแบบ — ใช้ taste-design skill framework', 'ใช้สกิล `level-atmosphere`',
    'เพิ่มสกิลใหม่ .agents/skills/test/SKILL.md'
  ]})
  assert.deepEqual(record.ids,['level-atmosphere','generate2dsprite','taste-design'])
})
