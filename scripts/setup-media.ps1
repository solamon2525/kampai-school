# Windows user scope only. Keep this file ASCII for Windows PowerShell 5.1.
$ErrorActionPreference = 'Stop'
$env:PSModulePath = "$PSHOME\Modules;" + $env:PSModulePath
$links = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links'
$packages = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Packages'
$bin = Join-Path $env:LOCALAPPDATA 'Programs\Kampai\Godot-4.4.1'
$aliasPath = Join-Path $bin 'godot.exe'
$pythonDir = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312'

function Update-SessionPath {
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' +
        [Environment]::GetEnvironmentVariable('Path','User')
}

function Install-UserPackage([string]$Id, [string]$Version) {
    if (!(Get-Command winget.exe -ErrorAction SilentlyContinue)) {
        throw "Install Microsoft App Installer (winget) or install $Id manually."
    }
    $options = @('install','--id',$Id,'--exact','--source','winget','--scope','user',
        '--silent','--disable-interactivity','--accept-source-agreements','--accept-package-agreements')
    if ($Version) { $options += @('--version',$Version) }
    & winget.exe @options
    if ($LASTEXITCODE -ne 0) { throw "WinGet failed for $Id ($LASTEXITCODE)" }
    Update-SessionPath
}

function Find-Godot441 {
    $name = 'Godot_v4.4.1-stable_win64.exe'
    $candidates = @([Environment]::GetEnvironmentVariable('GODOT_BIN','User'), $env:GODOT_BIN,
        (Get-Command godot.exe -ErrorAction SilentlyContinue).Source,
        "$env:SystemDrive\Godot\$name", "$env:ProgramFiles\Godot\$name",
        "$env:LOCALAPPDATA\Programs\Godot\$name")
    $candidates += @(Get-ChildItem "$packages\GodotEngine.GodotEngine_*\$name" -File -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty FullName)
    foreach ($file in $candidates) {
        if (!$file -or !(Test-Path -LiteralPath $file -PathType Leaf)) { continue }
        $editor = $file -replace '_console\.exe$', '.exe'
        if (!(Test-Path -LiteralPath $editor -PathType Leaf)) { continue }
        $version = & $editor --headless --version | Out-String
        if ($LASTEXITCODE -eq 0 -and $version -match '^4\.4\.1\.stable') { return $editor }
    }
}

Update-SessionPath
$paths = @()
$python = Get-Command python.exe -ErrorAction SilentlyContinue
if (!$python -or $python.Source -like '*\WindowsApps\python.exe') {
    if (!(Test-Path -LiteralPath "$pythonDir\python.exe")) { Install-UserPackage 'Python.Python.3.12' }
    if (Test-Path -LiteralPath "$pythonDir\python.exe") { $paths += $pythonDir }
}
$env:Path += ';' + $links
if (!(Get-Command ffmpeg.exe -ErrorAction SilentlyContinue) -or !(Get-Command ffprobe.exe -ErrorAction SilentlyContinue)) {
    Install-UserPackage 'Gyan.FFmpeg' '9.1'
}
$editor = Find-Godot441
if (!$editor) {
    Install-UserPackage 'GodotEngine.GodotEngine' '4.4.1'
    $editor = Find-Godot441
}
if (!$editor) { throw 'Godot 4.4.1 stable not found after installation.' }

# A versioned portable Godot file needs a short executable name for Node and Python.
if ((Split-Path $editor -Leaf) -ne 'godot.exe') {
    if (!(Test-Path -LiteralPath $aliasPath)) {
        New-Item -ItemType Directory -Path $bin -Force | Out-Null
        try { New-Item -ItemType HardLink -Path $aliasPath -Target $editor | Out-Null }
        catch { [IO.File]::Copy($editor,$aliasPath,$false) }
    }
    if ((Get-FileHash -LiteralPath $aliasPath).Hash -ne (Get-FileHash -LiteralPath $editor).Hash) {
        throw "Different binary at $aliasPath. Preserved; check manually."
    }
    $paths += $bin
}
if (Test-Path -LiteralPath $links) { $paths += $links }

# Preserve unexpanded variables, registry value type, and all unrelated PATH entries.
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
try {
    $raw = $key.GetValue('Path', $null, [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
    $kind = if ($null -eq $raw) { [Microsoft.Win32.RegistryValueKind]::ExpandString } else { $key.GetValueKind('Path') }
    $existing = @([Environment]::ExpandEnvironmentVariables([string]$raw).Split(';') | ForEach-Object { $_.TrimEnd('\') })
    $missing = @($paths | Where-Object { $existing -notcontains $_ })
    $updated = (($missing + @($raw)) -join ';').TrimEnd(';')
    if ($paths -contains $pythonDir -and $existing -contains $pythonDir) {
        $rest = @($updated.Split(';') | Where-Object { [Environment]::ExpandEnvironmentVariables($_).TrimEnd('\') -ne $pythonDir })
        $updated = (@($pythonDir) + $rest) -join ';'
    }
    if ($updated -ne ([string]$raw).TrimEnd(';')) { $key.SetValue('Path', $updated, $kind) }
} finally { $key.Close() }
foreach ($setting in @{ PYTHONUTF8='1'; GODOT_BIN=$editor }.GetEnumerator()) {
    if ([Environment]::GetEnvironmentVariable($setting.Key,'User') -ne $setting.Value) {
        [Environment]::SetEnvironmentVariable($setting.Key,$setting.Value,'User')
    }
}
Write-Output 'Windows user tools configured. Reopen Codex and terminals to refresh PATH.'
