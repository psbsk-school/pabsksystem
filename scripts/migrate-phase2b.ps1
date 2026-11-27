param(
  [Parameter(Mandatory = $true)]
  [string]$AdminPassword,
  [string]$ApiUrl = 'https://script.google.com/macros/s/AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF/exec',
  [int]$ChunkSize = 40
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$my = 'C:\xampp\mysql\bin\mysql.exe'
if (-not (Test-Path $my)) { throw "mysql.exe not found: $my" }

function Post($obj) {
  $payload = $obj | ConvertTo-Json -Depth 12 -Compress
  $body = [System.Text.Encoding]::UTF8.GetBytes($payload)
  return Invoke-RestMethod -Uri $ApiUrl -Method Post -Body $body `
    -Headers @{ 'Content-Type' = 'text/plain;charset=utf-8' } -TimeoutSec 180
}

function Q([string]$sql) {
  $raw = & $my -u root --default-character-set=utf8mb4 --batch --raw --skip-column-names -D bskpa_system -e $sql
  if ($LASTEXITCODE -ne 0) { throw "mysql query failed: $sql" }
  return $raw
}

function Rows([string]$sql) {
  $out = @()
  Q $sql | ForEach-Object { if ($_ -match '^\{') { $out += ($_ | ConvertFrom-Json) } }
  return ,$out
}

$login = Post @{ action = 'login'; username = 'admin'; password = $AdminPassword }
if (-not $login.ok) { throw "login failed: $($login.error)" }
$token = $login.token

$criteria = Rows "SELECT JSON_OBJECT('id',id,'track',track,'part',part,'code',code,'title',title,'max_points',max_points,'sort_order',sort_order) FROM eval_criteria ORDER BY id;"
$evals = Rows "SELECT JSON_OBJECT('id',id,'pa_submission_id',pa_submission_id,'committee_id',committee_id,'round',round,'score',score,'workload_pass',workload_pass,'part1_score',part1_score,'part2_score',part2_score,'comment',``comment``,'strengths',strengths,'improvements',improvements,'other_comments',other_comments,'status',status,'evaluated_at',evaluated_at) FROM evaluations ORDER BY id;"
$scores = Rows "SELECT JSON_OBJECT('id',id,'evaluation_id',evaluation_id,'criterion_id',criterion_id,'level',level,'points',points) FROM eval_scores ORDER BY id;"
$assigns = Rows "SELECT JSON_OBJECT('id',id,'user_id',user_id,'fiscal_year_id',fiscal_year_id,'committee_id',committee_id,'seq',seq) FROM eval_assignments ORDER BY id;"

Write-Output "from DB: criteria=$($criteria.Count) evaluations=$($evals.Count) eval_scores=$($scores.Count) eval_assignments=$($assigns.Count)"

$jobs = @(
  @{ table = 'eval_criteria'; rows = @($criteria) },
  @{ table = 'evaluations'; rows = @($evals) },
  @{ table = 'eval_scores'; rows = @($scores) },
  @{ table = 'eval_assignments'; rows = @($assigns) }
)

foreach ($job in $jobs) {
  $all = @($job.rows)
  $added = 0
  $updated = 0
  $batches = [Math]::Ceiling($all.Count / $ChunkSize)
  for ($i = 0; $i -lt $all.Count; $i += $ChunkSize) {
    $part = @($all | Select-Object -Skip $i -First $ChunkSize)
    $res = Post @{ action = 'adminUpsert'; token = $token; table = $job.table; rows = $part }
    if (-not $res.ok) { throw "$($job.table) batch at $i failed: $($res.error)" }
    $added += [int]$res.added
    $updated += [int]$res.updated
    Write-Output "$($job.table): batch $([int]($i / $ChunkSize) + 1)/$batches -> added=$($res.added) updated=$($res.updated)"
  }
  Write-Output "$($job.table) DONE: added=$added updated=$updated"
}

$counts = Post @{ action = 'adminCounts'; token = $token }
Write-Output "SHEETS: $($counts.counts | ConvertTo-Json -Compress)"
