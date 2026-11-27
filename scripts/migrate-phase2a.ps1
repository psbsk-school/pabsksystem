param(
  [Parameter(Mandatory = $true)]
  [string]$AdminPassword,
  [string]$ApiUrl = 'https://script.google.com/macros/s/AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF/exec'
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$my = 'C:\xampp\mysql\bin\mysql.exe'
if (-not (Test-Path $my)) { throw "mysql.exe not found: $my" }

function Post($obj) {
  $payload = $obj | ConvertTo-Json -Depth 12 -Compress
  $body = [System.Text.Encoding]::UTF8.GetBytes($payload)
  return Invoke-RestMethod -Uri $ApiUrl -Method Post -Body $body `
    -Headers @{ 'Content-Type' = 'text/plain;charset=utf-8' } -TimeoutSec 120
}

function Q([string]$sql) {
  $raw = & $my -u root --default-character-set=utf8mb4 --batch --raw --skip-column-names -D bskpa_system -e $sql
  if ($LASTEXITCODE -ne 0) { throw "mysql query failed: $sql" }
  return $raw
}

$login = Post @{ action = 'login'; username = 'admin'; password = $AdminPassword }
if (-not $login.ok) { throw "login failed: $($login.error)" }
$token = $login.token

$fiscal = @()
Q "SELECT JSON_OBJECT('id',id,'year_name',year_name,'start_date',start_date,'end_date',end_date,'is_active',is_active,'round1_open',round1_open,'round2_open',round2_open,'view1_open',view1_open,'view2_open',view2_open) FROM fiscal_years ORDER BY id;" | ForEach-Object {
  if ($_ -match '^\{') { $fiscal += ($_ | ConvertFrom-Json) }
}

$subs = @()
Q "SELECT JSON_OBJECT('id',id,'user_id',user_id,'fiscal_year_id',fiscal_year_id,'pa_agreement_link',pa_agreement_link,'report_1_link',report_1_link,'report_2_link',report_2_link,'updated_at',updated_at) FROM pa_submissions ORDER BY id;" | ForEach-Object {
  if ($_ -match '^\{') { $subs += ($_ | ConvertFrom-Json) }
}

Write-Output "fiscal_years from DB: $($fiscal.Count)"
Write-Output "pa_submissions from DB: $($subs.Count)"

$r1 = Post @{ action = 'adminUpsert'; token = $token; table = 'fiscal_years'; rows = @($fiscal) }
Write-Output "fiscal_years: $($r1 | ConvertTo-Json -Compress)"
$r2 = Post @{ action = 'adminUpsert'; token = $token; table = 'pa_submissions'; rows = @($subs) }
Write-Output "pa_submissions: $($r2 | ConvertTo-Json -Compress)"
