param(
  [string]$ExportFile = (Join-Path $env:TEMP 'bskpa-users-export.json'),
  [string]$ApiUrl = 'https://script.google.com/macros/s/AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF/exec',
  [string]$Secret = 'bskpa-migrate-2026'
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

if (-not (Test-Path $ExportFile)) { throw "ไม่พบไฟล์ส่งออก: $ExportFile (รัน scripts/export-users.ps1 ก่อน)" }
$parsed = Get-Content $ExportFile -Raw -Encoding UTF8 | ConvertFrom-Json
$users = @($parsed)
Write-Output "users from export: $($users.Count)"

$my = 'C:\xampp\mysql\bin\mysql.exe'
function Q([string]$sql) {
  $raw = & $my -u root --default-character-set=utf8mb4 --batch --raw -D bskpa_system -e $sql
  if ($LASTEXITCODE -ne 0) { throw "mysql query failed: $sql" }
  return $raw
}

# --- signatures ---
$sigDir = 'C:\xampp\htdocs\bskpa-system\uploads\signatures'
foreach ($u in $users) {
  if (-not $u.signature_path) { continue }
  $name = Split-Path $u.signature_path -Leaf
  $file = Join-Path $sigDir $name
  if (-not (Test-Path $file)) { Write-Output "WARN missing signature: $file"; continue }
  $bytes = [System.IO.File]::ReadAllBytes($file)
  $mime = if ($name -match '\.png$') { 'image/png' } elseif ($name -match '\.jpe?g$') { 'image/jpeg' } elseif ($name -match '\.webp$') { 'image/webp' } else { '' }
  if (-not $mime) { Write-Output "WARN unknown signature type: $name"; continue }
  $u | Add-Member -NotePropertyName signature_upload -NotePropertyValue @{
    name = $name; mimeType = $mime; dataBase64 = [Convert]::ToBase64String($bytes)
  } -Force
}

# --- settings ---
$settings = @()
Q "SELECT k, v, updated_at FROM settings;" | Select-Object -Skip 1 | ForEach-Object {
  $c = $_ -split "`t"
  $settings += @{ k = $c[0]; v = $c[1]; updated_at = $c[2] }
}

# --- fiscal years ---
$fiscal = @()
$sql = "SELECT JSON_OBJECT('id',id,'year_name',year_name,'start_date',start_date,'end_date',end_date,'is_active',is_active,'round1_open',round1_open,'round2_open',round2_open,'view1_open',view1_open,'view2_open',view2_open) FROM fiscal_years ORDER BY id;"
Q $sql | ForEach-Object {
  if ($_ -match '^\{') { $fiscal += ($_ | ConvertFrom-Json) }
}

$payload = @{
  action = 'adminImport'
  secret = $Secret
  replace = $true
  users = $users
  settings = $settings
  fiscal_years = $fiscal
} | ConvertTo-Json -Depth 12 -Compress

Write-Output "payload bytes: $([System.Text.Encoding]::UTF8.GetByteCount($payload))"

# ส่งเป็นไบต์ UTF-8 ชัดเจน (PS 5.1 จะแปลง string body เป็น ASCII ทำให้ภาษาไทยกลายเป็น ?)
$bodyBytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
try {
  $r = Invoke-RestMethod -Uri $ApiUrl -Method Post -Body $bodyBytes `
    -Headers @{ 'Content-Type' = 'text/plain;charset=utf-8' } -TimeoutSec 120
  $r | ConvertTo-Json -Depth 6
} catch {
  Write-Output "ERROR: $($_.Exception.Message)"
  if ($_.ErrorDetails) { Write-Output $_.ErrorDetails.Message }
  throw
}
