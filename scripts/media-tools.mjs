import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const windows = process.platform === 'win32'

// Existing terminals keep their old environment after a user PATH update.
function userEnvironment() {
  if (!windows) return process.env
  const read = [
    '$env:PSModulePath = "$PSHOME\\Modules;" + $env:PSModulePath',
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    "$p = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')",
    "[PSCustomObject]@{Path=$p;PYTHONUTF8=[Environment]::GetEnvironmentVariable('PYTHONUTF8','User');GODOT_BIN=[Environment]::GetEnvironmentVariable('GODOT_BIN','User')} | ConvertTo-Json -Compress",
  ].join(';')
  const user = JSON.parse(execFileSync('powershell.exe', ['-NoProfile','-NonInteractive','-Command',read], { encoding:'utf8' }).replace(/^\uFEFF/,''))
  const env = { ...process.env }
  for (const key of Object.keys(env)) if (key.toLowerCase() === 'path') delete env[key]
  return { ...env, Path:user.Path, PYTHONUTF8:user.PYTHONUTF8 ?? '', GODOT_BIN:user.GODOT_BIN ?? '' }
}

export function checkMediaTools(env = process.env) {
  const python = windows ? 'python.exe' : 'python3'
  const checks = [
    ['FFmpeg', 'ffmpeg', ['-version'], /^ffmpeg version (?:5\.[1-9]|[6-9]|\d{2,})[.\s-]/i],
    ['FFprobe', 'ffprobe', ['-version'], /^ffprobe version (?:5\.[1-9]|[6-9]|\d{2,})[.\s-]/i],
    ['Godot', 'godot', ['--headless','--version'], /^4\.4\.1\.stable/],
    ['Python UTF-8', python, ['-B','-c',String.raw`import sys,locale; print(sys.version.split()[0],sys.flags.utf8_mode,sys.stdout.encoding,locale.getpreferredencoding(False),'\u0e44\u0e17\u0e22')`], /^\d+\.\d+\.\d+ 1 utf-8 utf-8 ไทย$/i],
  ]
  if (env.GODOT_BIN) checks.push(['GODOT_BIN',env.GODOT_BIN,['--headless','--version'],/^4\.4\.1\.stable/])
  return checks.map(([label,cmd,args,pattern]) => {
    const result = spawnSync(cmd,args,{env,encoding:'utf8',timeout:12000,windowsHide:true})
    const value = result.stdout?.split(/\r?\n/)[0].trim() || result.error?.code || 'ตรวจไม่ได้'
    return { label, value, ok: result.status === 0 && pattern.test(value) }
  })
}

export function mediaDoctor() {
  const current = checkMediaTools()
  let results = current
  if (windows && (current.some(r => !r.ok) || !process.env.GODOT_BIN)) {
    for (const row of current.filter(r => !r.ok)) console.warn('เซสชันเดิมยังไม่พร้อม:', row.label, row.value)
    results = checkMediaTools(userEnvironment())
    console.log('ตรวจจากค่าผู้ใช้ Windows · เปิด Codex และ Terminal ใหม่เพื่อรับค่าล่าสุด')
  }
  for (const row of results) console.log(row.ok ? '✓' : '!',row.label,row.value)
  if (results.some(r => !r.ok)) console.warn('ต้องใช้ FFmpeg/FFprobe 5.1+, Godot 4.4.1 และ Python UTF-8 · Windows ใช้ pnpm setup:tools')
  return results.every(r => r.ok)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (windows) {
    execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('./setup-media.ps1', import.meta.url))],{stdio:'inherit'})
  }
  if (!mediaDoctor() && windows) process.exitCode = 1
}
