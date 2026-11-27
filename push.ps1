param(
  [Parameter(Mandatory = $true)]
  [string]$Message
)

$ErrorActionPreference = 'Stop'

Write-Host "[1/2] clasp push -> Google Apps Script" -ForegroundColor Cyan
clasp push
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[2/2] git push -> GitHub" -ForegroundColor Cyan
& git add -A
& git commit -m $Message
$commitCode = $LASTEXITCODE
if ($commitCode -ne 0 -and $commitCode -ne 1) { exit $commitCode }

& git push
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Done." -ForegroundColor Green
