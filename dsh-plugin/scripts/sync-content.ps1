<#
.SYNOPSIS
  Refresh dsh-plugin/content from the skill repository root (skills/, prompts/, references/, README.md, LICENSE).

.DESCRIPTION
  Only writes inside this plugin folder: content/ and snapshot.json.
  It never modifies the repository root or anything outside the plugin folder.
  When -RepoRoot is omitted it first looks for a sibling skill-source/ folder
  (private engineering repo layout), then falls back to the parent folder
  (public repo layout, where skills/ prompts/ references/ live at repo root).

.EXAMPLE
  From the dsh-plugin folder:
    pwsh -NoProfile -File scripts/sync-content.ps1
    pwsh -NoProfile -File scripts/sync-content.ps1 -RepoRoot ..\skill-source
    pwsh -NoProfile -File scripts/sync-content.ps1 -RepoRoot C:\path\to\voyageur-skills
#>
param(
    [string]$RepoRoot = ''
)
$ErrorActionPreference = 'Stop'

$PluginDir = Split-Path -Parent $PSScriptRoot
if (-not $RepoRoot) {
    $siblingSource = Join-Path (Split-Path -Parent $PluginDir) 'skill-source'
    if (Test-Path -LiteralPath (Join-Path $siblingSource 'skills')) {
        $RepoRoot = $siblingSource
    } else {
        $RepoRoot = Split-Path -Parent $PluginDir
    }
}
$RepoRoot = [System.IO.Path]::GetFullPath($RepoRoot)
$PluginDir = [System.IO.Path]::GetFullPath($PluginDir)
$ContentDir = Join-Path $PluginDir 'content'

$required = @('skills', 'prompts', 'references', 'README.md', 'LICENSE')
foreach ($name in $required) {
    $p = Join-Path $RepoRoot $name
    if (-not (Test-Path -LiteralPath $p)) {
        throw "Source not found: $p (pass -RepoRoot <repo root> from the skill repository)"
    }
}

# Safety: source must not be the plugin itself or its content snapshot.
if ($RepoRoot -eq $PluginDir -or $RepoRoot -eq $ContentDir) {
    throw "Refusing to sync: RepoRoot and plugin directory are the same: $RepoRoot"
}

if (-not (Test-Path -LiteralPath $ContentDir)) {
    New-Item -ItemType Directory -Path $ContentDir -Force | Out-Null
}

foreach ($name in @('skills', 'prompts', 'references')) {
    $target = Join-Path $ContentDir $name
    if (Test-Path -LiteralPath $target) {
        Remove-Item -LiteralPath $target -Recurse -Force
    }
    Copy-Item -LiteralPath (Join-Path $RepoRoot $name) -Destination $target -Recurse -Force
}
foreach ($name in @('README.md', 'LICENSE')) {
    Copy-Item -LiteralPath (Join-Path $RepoRoot $name) -Destination (Join-Path $ContentDir $name) -Force
}

$files = @(Get-ChildItem -LiteralPath $ContentDir -Recurse -File)
$snapshot = [ordered]@{
    files     = $files.Count
    fetchedAt = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ssK')
    ref       = 'main'
    source    = 'https://github.com/Voyageur-jieke/voyageur-skills'
}
$json = ($snapshot | ConvertTo-Json) + [Environment]::NewLine
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $PluginDir 'snapshot.json'), $json, $utf8NoBom)

Write-Host ("Synced {0} files from {1} -> {2}" -f $files.Count, $RepoRoot, $ContentDir)
Write-Host ("Snapshot written: {0}" -f (Join-Path $PluginDir 'snapshot.json'))
