param(
  [string]$Description = 'phase1 backend',
  [switch]$SkipPush
)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

$sid = (Get-Content '.clasp.json' -Raw | ConvertFrom-Json).scriptId
$deployment = 'AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF'

if (-not $SkipPush) {
  Write-Output '--- clasp push ---'
  clasp push --force 2>&1 | Write-Output
  if ($LASTEXITCODE -ne 0) { throw 'clasp push failed' }
}

# clasp อาจรีเฟรช token ระหว่าง push → อ่านใหม่เสมอ
$cfg = Get-Content (Join-Path $env:USERPROFILE '.clasprc.json') -Raw | ConvertFrom-Json
$tok = $cfg.tokens.default.access_token
$h = @{ Authorization = "Bearer $tok"; 'Content-Type' = 'application/json' }

Write-Output '--- create version ---'
$v = Invoke-RestMethod -Method Post -Uri "https://script.googleapis.com/v1/projects/$sid/versions" `
  -Headers $h -Body (@{ description = $Description } | ConvertTo-Json) -TimeoutSec 60
Write-Output "version=$($v.versionNumber)"

Write-Output '--- update deployment ---'
$u = Invoke-RestMethod -Method Put -Uri "https://script.googleapis.com/v1/projects/$sid/deployments/$deployment" `
  -Headers $h -Body (@{ deploymentConfig = @{ versionNumber = $v.versionNumber } } | ConvertTo-Json) -TimeoutSec 60
Write-Output "deployment version=$($u.deploymentConfig.versionNumber)"

$url = "https://script.google.com/macros/s/$deployment/exec?action=health"
try {
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30
  Write-Output "HEALTH $($r.StatusCode): $($r.Content)"
} catch {
  Write-Output "HEALTH FAILED: $([int]$_.Exception.Response.StatusCode) — ถ้า 403 ให้เปิด Apps Script > Deploy > Manage deployments > ✏️ > Done/Allow แล้วลองใหม่"
}
