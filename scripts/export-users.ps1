param(
  [string]$OutFile = (Join-Path $env:TEMP 'bskpa-users-export.json')
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$mysql = 'C:\xampp\mysql\bin\mysql.exe'
if (-not (Test-Path $mysql)) { throw "mysql.exe not found: $mysql" }

$sql = @(
  "SELECT JSON_OBJECT("
  "'id',id,'username',username,'prefix',prefix,'first_name',first_name,'last_name',last_name,"
  "'id_card',id_card,'personnel_type',personnel_type,'position',position,"
  "'academic_standing',academic_standing,'department',department,'subject_group',subject_group,"
  "'grade_level',grade_level,'room',room,'salary_rank',salary_rank,'salary_amount',salary_amount,"
  "'is_head_department',is_head_department,'is_head_grade',is_head_grade,"
  "'committee_position',committee_position,'signature_path',signature_path,"
  "'role',role,'status',status,'created_at',created_at) "
  "FROM users ORDER BY id;"
) -join ''

$raw = & $mysql -u root --default-character-set=utf8mb4 --batch --raw --skip-column-names -D bskpa_system -e $sql
if ($LASTEXITCODE -ne 0) { throw "mysql query failed" }

$users = @()
foreach ($line in $raw) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $u = $line | ConvertFrom-Json
  if ($u.id_card) {
    $digits = ($u.id_card -replace '\D', '')
    $u | Add-Member -NotePropertyName password_plain -NotePropertyValue ('bsk' + $digits.Substring($digits.Length - 4)) -Force
  } else {
    # กรรมการและบัญชีต้นทางไม่มีบัตร → สุ่มรหัสใหม่ (4 ตัวเลข + 2 ตัวอักษร a-z สลับ)
    $chars = @()
    for ($i = 0; $i -lt 4; $i++) { $chars += [char]([int]([char]'0') + (Get-Random -Maximum 10)) }
    for ($i = 0; $i -lt 2; $i++) { $chars += [char]([int]([char]'a') + (Get-Random -Maximum 26)) }
    $shuffled = $chars | Sort-Object { Get-Random }
    $u | Add-Member -NotePropertyName password_plain -NotePropertyValue (($shuffled) -join '') -Force
  }
  $users += $u
}

$json = $users | ConvertTo-Json -Depth 8
[System.IO.File]::WriteAllText($OutFile, $json, (New-Object System.Text.UTF8Encoding($false)))

Write-Output "Exported $($users.Count) users -> $OutFile"
Write-Output "With id_card (password derived): $(@($users | Where-Object { $_.id_card }).Count)"
Write-Output "Reset (random password): $(@($users | Where-Object { -not $_.id_card }).Count)"
