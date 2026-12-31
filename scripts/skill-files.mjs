import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { isUtf8 } from 'node:buffer'
import { execFileSync } from 'node:child_process'

// Machine-readable GitHub annotations contain only the skill ID and a fixed code.
export function skillIssue(id, reason) {
  if (process.env.GITHUB_ACTIONS === 'true' && /^[a-z0-9-]+$/.test(id)) {
    console.error('::error title=Kampai skills::kampai-skill:' + id + ':' + reason)
  }
}

export function checkPath(path) {
  if (!path.split('/').every(p => /^[\w.@ +()-]+$/.test(p) && !/[. ]$/.test(p)
    && !/^(\.git|\.env.*|node_modules|con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(p))) {
    throw Error('Unsafe skill path: ' + path)
  }
}

export function readFiles(dir, excluded = [], files = new Map(), prefix = '') {
  if (!fs.lstatSync(dir).isDirectory()) throw Error('Expected real directory: ' + dir)
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = prefix + entry.name
    if (excluded.includes(name) || ['__pycache__', '.DS_Store', 'Thumbs.db'].includes(entry.name)) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) readFiles(path, excluded, files, name + '/')
    else if (entry.isFile()) files.set(name, fs.readFileSync(path))
    else throw Error('Unsupported link: ' + path)
  }
  return files
}

export function digest(files) {
  const hash = createHash('sha256')
  for (const name of [...files.keys()].sort()) {
    const buf = files.get(name)
    const data = buf.includes(0) || !isUtf8(buf) ? buf : Buffer.from(buf.toString().replaceAll('\r\n', '\n'))
    hash.update(JSON.stringify([name, data.length])).update(data)
  }
  return hash.digest('hex')
}

// Read only pinned blobs, without checking out or running a third-party repository.
export function githubFiles(skill, cache) {
  const { repo, rev, path, exclude = [] } = skill
  if (!/^[\w-]+\/[\w.-]+$/.test(repo) || !/^[a-f0-9]{40}$/.test(rev)) throw Error('Expected owner/repo and full commit SHA')
  if (path) checkPath(path)
  const key = repo + '@' + rev
  if (!cache.has(key)) {
    const dir = fs.mkdtempSync(join(tmpdir(), 'kampai-fetch-'))
    const git = (args, input) => execFileSync('git', args, { cwd: dir, input, maxBuffer: 64 * 1024 ** 2, timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
    cache.set(key, { dir, git })
    git(['init', '--quiet', '--bare'])
    git(['fetch', '--quiet', '--no-tags', '--depth=1', 'https://github.com/' + repo + '.git', rev])
  }
  const { git } = cache.get(key)
  const rows = git(['ls-tree', '-rz', rev + ':' + path]).toString().split('\0').filter(Boolean)
  const names = new Set()
  const entries = []
  for (const row of rows) {
    const match = /^100(644|755) blob ([a-f0-9]{40})\t(.+)$/.exec(row)
    if (!match) throw Error('Unsupported entry: ' + row)
    const [, , oid, name] = match
    if (exclude.includes(name)) continue
    checkPath(name)
    if (names.has(name.toLowerCase())) throw Error('Duplicate path: ' + name)
    names.add(name.toLowerCase())
    entries.push({ oid, name })
  }
  const bytes = git(['cat-file', '--batch'], entries.map(e => e.oid + '\n').join(''))
  let offset = 0
  const files = new Map()
  for (const { oid, name } of entries) {
    const end = bytes.indexOf(10, offset)
    const [id, type, size] = bytes.toString('ascii', offset, end).split(' ')
    if (id !== oid || type !== 'blob') throw Error('Missing blob: ' + name)
    offset = end + 1 + Number(size)
    files.set(name, bytes.subarray(end + 1, offset++))
  }
  if (!files.has('SKILL.md')) throw Error('Missing SKILL.md')
  return files
}

export function install(target, files, expected) {
  if (digest(files) !== expected) throw Error('Source differs from registry: ' + target)
  fs.mkdirSync(dirname(target), { recursive: true })
  if (!fs.lstatSync(dirname(target)).isDirectory()) throw Error('Linked skill root')
  const stage = fs.mkdtempSync(join(dirname(target), '.install-'))
  try {
    for (const [name, data] of files) {
      checkPath(name)
      const dest = join(stage, name)
      fs.mkdirSync(dirname(dest), { recursive: true })
      fs.writeFileSync(dest, data, { flag: 'wx' })
    }
    if (fs.lstatSync(target, { throwIfNoEntry: false })) throw Error('Already present: ' + target)
    fs.renameSync(stage, target)
  } finally {
    fs.rmSync(stage, { recursive: true, force: true })
  }
}
