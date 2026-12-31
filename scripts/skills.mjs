import fs from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { mediaDoctor } from './media-tools.mjs'
import { createRequire } from 'node:module'
import { checkPath, digest, githubFiles, install, readFiles, skillIssue } from './skill-files.mjs'

const [command, ...args] = process.argv.slice(2).filter(a => a !== '--')
const registry = 'tooling/skills-registry.json'
const catalog = JSON.parse(fs.readFileSync(registry))
const { skills, overlaps } = catalog
const cache = new Map()
const project = '.agents/skills'
const personal = join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'skills')
const roots = { guide: 'game-studio', personal, manual: personal }
const problems = []
const report = message => { problems.push(message); console.error('! ' + message) }
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const isPersonal = s => ['personal', 'manual'].includes(s.kind)

function list() {
  const query = args.join(' ').toLowerCase()
  for (const [id, s] of Object.entries(skills).sort((a,b) => a[1].category.localeCompare(b[1].category, 'th'))) {
    const line = [s.category, id, s.kind, s.use, s.repo || ''].join(' | ')
    if (line.toLowerCase().includes(query)) console.log(line)
  }
  console.log('งานใกล้กัน (เริ่มจากตัวแรก แล้วเลือกตามโจทย์)')
  for (const group of overlaps) if (group.some(id => [id, skills[id].category, skills[id].use].join(' ').toLowerCase().includes(query))) console.log(group.join(' / '))
}

function register() {
  const [id, repo, rev, path, category, use, similar] = args
  if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id) || id in skills || !category || !use || (similar && !Object.hasOwn(skills, similar))) {
    throw Error('skills:add <new-id> <owner/repo> <40-char-sha> <path or .> <category> "<use>" [similar-id]')
  }
  const s = { category, use, kind: 'github', repo, rev, path: path === '.' ? '' : path }
  const files = githubFiles(s, cache)
  const doc = files.get('SKILL.md').toString()
  if (!/^name:\s*\S/m.test(doc) || !/^description:\s*\S/m.test(doc)) throw Error('invalid SKILL.md')
  s.sha256 = digest(files)
  if (digest(readFiles(join(project, id))) !== s.sha256) throw Error('Local copy differs from GitHub')
  for (const [other, entry] of Object.entries(skills)) {
    const folder = join(roots[entry.kind] || project, other)
    if (entry.sha256 === s.sha256 || (fs.existsSync(join(folder,'SKILL.md')) &&
        digest(readFiles(folder, entry.exclude)) === s.sha256)) throw Error('Duplicate of ' + other)
  }
  skills[id] = s
  if (similar) overlaps.push([similar, id])
  fs.writeFileSync(registry, JSON.stringify(catalog, null, 2) + '\n')
  console.log('ลงทะเบียนแล้ว ตรวจ diff ก่อน commit', id)
}

function inspect(sync) {
  const requested = args.filter(a => a !== '--personal')
  for (const id of requested) if (!Object.hasOwn(skills,id)) throw Error('Unknown skill: '+id)
  const seen = new Map()
  let ready = 0
  for (const [id,s] of Object.entries(skills)) {
    if (requested.length && !requested.includes(id)) continue
    checkPath(id)
    if (id.includes('/') || !s.category || !s.use) throw Error('Invalid entry ' + id)
    const folder = join(roots[s.kind] || project, id)
    try {
      if (!fs.lstatSync(folder, { throwIfNoEntry:false })) {
        if (isPersonal(s) && (s.kind === 'manual' || !args.includes('--personal'))) {
          console.log('ตัวเลือกส่วนตัว ยังไม่มี:', id)
          continue
        }
        if (!sync || !['template','github','personal'].includes(s.kind)) throw Error('missing')
        const files = s.kind === 'template' ? new Map([['SKILL.md',fs.readFileSync('tooling/compact-layout.md')]]) : githubFiles(s, cache)
        install(folder, files, s.sha256)
        console.log('ติดตั้ง', id)
      }
      const files = readFiles(folder, s.exclude)
      const doc = files.get('SKILL.md')?.toString() || ''
      if (!/^name:\s*\S/m.test(doc) || !/^description:\s*\S/m.test(doc)) throw Error('invalid SKILL.md')
      const hash = digest(files)
      if (seen.has(hash)) console.warn(id,'เนื้อหาซ้ำกับ',seen.get(hash))
      seen.set(hash, id)
      if (s.sha256 && hash !== s.sha256) throw Error('local changes — retained')
      ready++
    } catch (e) {
      if (isPersonal(s) && !args.includes('--personal')) console.warn(id, e.message)
      else {
        const code = /Source differs|local changes/.test(e.message) ? 'hash'
          : /SKILL\.md/.test(e.message) ? 'metadata'
          : /missing|ENOENT/.test(e.message) ? 'missing'
          : /git fetch|git ls-tree|git cat-file/.test(e.message) ? 'fetch' : 'install'
        skillIssue(id, code)
        report(id + ' ' + e.message)
      }
    }
  }
  console.log('ตรวจผ่าน', ready, 'จาก', requested.length || Object.keys(skills).length, 'รวมคู่มือและตัวเลือกส่วนตัวที่เลือก')
  for (const root of [project, personal, 'game-studio']) {
    if (!fs.existsSync(root)) continue
    for (const id of fs.readdirSync(root)) {
      if (id.startsWith('.') || (Object.hasOwn(skills,id) && (roots[skills[id].kind] || project) === root)) continue
      const folder = join(root,id)
      if (!fs.existsSync(join(folder,'SKILL.md'))) continue
      try {
        const key = digest(readFiles(folder, skills[id]?.exclude))
        const same = seen.get(key)
        seen.set(key,id)
        console.warn(folder, same ? 'เนื้อหาซ้ำกับ ' + same : Object.hasOwn(skills,id) ? 'ชื่อซ้ำคนละตำแหน่ง' : 'ยังไม่ลงทะเบียน')
      } catch (e) { console.warn(folder, e.message) }
    }
  }
}

async function doctor() {
  console.log('Git',git('branch','--show-current'),git('rev-parse','--short','HEAD'), 'Node',process.version)
  if (Number(process.versions.node.split('.')[0]) < 22) report('ใช้ Node 22+')
  const require = createRequire(import.meta.url)
  try { console.log('Vite',require('vite/package.json').version) } catch { report('pnpm install --frozen-lockfile') }
  try {
    const browser = await require('playwright').chromium.launch({ timeout: 10000 })
    await browser.close()
    console.log('Chromium พร้อม')
  } catch { console.warn('ตรวจ UI ต้องใช้ pnpm exec playwright install chromium') }
  mediaDoctor()
  const env = ['.env','.env.local','.env.development','.env.development.local'].filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')).join('\n')
  for (const key of ['VITE_SUPABASE_URL','VITE_SUPABASE_ANON_KEY','VITE_SUPABASE_PUBLISHABLE_KEY','RESEND_API_KEY']) {
    console.log(key,process.env[key] || new RegExp('^'+key+'\\s*=\\s*[^\\s#]+','m').test(env) ? 'พบค่า' : 'ไม่พบในเครื่อง')
  }
  console.log('ตรวจสิทธิ์แยกตามงานใน Codex: GitHub, Supabase, Vercel, Canva, Figma, Stitch, Tripo')
}

try {
  if (command === 'list') list()
  else if (command === 'add') register()
  else if (['sync','doctor'].includes(command)) {
    inspect(command === 'sync')
    if (command === 'doctor') await doctor()
    if (problems.length) process.exitCode = 1
  } else throw Error('Expected list, add, sync or doctor')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  for (const { dir } of cache.values()) fs.rmSync(dir, { recursive:true, force:true })
}
