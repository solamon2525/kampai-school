import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { digest, install, readFiles, checkPath } from './skill-files.mjs'

test('registry, local guides and templates', () => {
  const { skills, overlaps } = JSON.parse(fs.readFileSync('tooling/skills-registry.json'))
  for (const group of overlaps) for (const id of group) assert.ok(skills[id])
  for (const [id,s] of Object.entries(skills)) {
    assert.ok(s.category && s.use)
    if (s.repo) assert.match(s.rev, /^[a-f0-9]{40}$/)
    if (['project','guide'].includes(s.kind)) {
      assert.ok(fs.existsSync(join(s.kind === 'guide' ? 'game-studio' : '.agents/skills',id,'SKILL.md')))
    } else assert.match(s.sha256,/^[a-f0-9]{64}$/)
  }
})

test('sync is repeatable, detects duplicates and preserves edits', t => {
  const dir = fs.mkdtempSync(join(tmpdir(),'kampai-test-'))
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}))
  fs.mkdirSync(join(dir,'tooling'))
  const tool = f => join(dir,'tooling',f)
  fs.copyFileSync('tooling/compact-layout.md',tool('compact-layout.md'))
  const registry = JSON.parse(fs.readFileSync('tooling/skills-registry.json'))
  fs.writeFileSync(tool('skills-registry.json'),JSON.stringify({skills:{'compact-layout':registry.skills['compact-layout']}, overlaps:[]}))
  const run = () => spawnSync(process.execPath,[resolve('scripts/skills.mjs'),'sync'],{cwd:dir,encoding:'utf8',env:{...process.env,CODEX_HOME:dir}})
  const target = join(dir,'.agents/skills/compact-layout')
  assert.equal(run().status,0)
  assert.equal(run().status,0)
  fs.mkdirSync(join(dir,'skills','copy'),{recursive:true})
  fs.copyFileSync(join(target,'SKILL.md'),join(dir,'skills/copy/SKILL.md'))
  assert.match(run().stderr,/เนื้อหาซ้ำ/)
  fs.appendFileSync(join(target,'SKILL.md'),'\nlocal edit')
  const before = digest(readFiles(target))
  assert.equal(run().status,1)
  assert.equal(digest(readFiles(target)),before)
})

test('rejects unsafe paths and bad pins before install', () => {
  for (const name of ['../x','a/../../x','C:/x','x\\y','.git/config','.env.local','/tmp/x']) assert.throws(()=>checkPath(name))
  assert.throws(()=>install('unused',new Map(),'bad'),/differs/)
  const hash = value => digest(new Map([['a',Buffer.from(value)]]))
  assert.equal(hash('a\r\n'),hash('a\n'))
  assert.notEqual(hash('a\0\r\n'),hash('a\0\n'))
})
