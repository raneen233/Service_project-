# Starts the whole platform on this computer: 13 services + API gateway + the website.
# Each one opens in its own (minimized) window so you can read its log.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File .\local-test\start-all.ps1
# Stop everything:    powershell -ExecutionPolicy Bypass -File .\local-test\stop-all.ps1

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $env:TEMP 'learning-platform-pids.txt'

# Order matters a little: services others depend on start first.
$services = @(
  @{ name = 'auth-service';         port = 3013 },
  @{ name = 'notification-service'; port = 3012 },
  @{ name = 'enrollment-service';   port = 3005 },
  @{ name = 'payment-service';      port = 3006 },
  @{ name = 'course-service';       port = 3001 },
  @{ name = 'review-service';       port = 3002 },
  @{ name = 'progress-service';     port = 3011 },
  @{ name = 'lesson-service';       port = 3003 },
  @{ name = 'qa-service';           port = 3004 },
  @{ name = 'quiz-service';         port = 3007 },
  @{ name = 'assignment-service';   port = 3008 },
  @{ name = 'chat-service';         port = 3009 },
  @{ name = 'live-session-service'; port = 3010 },
  @{ name = 'api-gateway';          port = 8080 }
)

# 1. Check every service has its settings, packages and a build
foreach ($s in $services) {
  $dir = Join-Path $root "backend\$($s.name)"
  if (-not (Test-Path "$dir\.env")) { throw "$($s.name) has no .env file. Copy .env.example to .env and fill it in." }
  if (-not (Test-Path "$dir\node_modules")) {
    Write-Host "Installing packages for $($s.name) (first time only)..."
    Push-Location $dir; npm install --no-audit --no-fund; Pop-Location
  }
  if (-not (Test-Path "$dir\dist\main.js")) {
    Write-Host "Building $($s.name)..."
    Push-Location $dir; npm run build; Pop-Location
  }
}
$web = Join-Path $root 'frontend\learning-platform'
if (-not (Test-Path "$web\node_modules")) {
  Write-Host 'Installing packages for the website (first time only)...'
  Push-Location $web; npm install --no-audit --no-fund; Pop-Location
}

# 2. Start each one in its own minimized window
$pids = @()
foreach ($s in $services) {
  $dir = Join-Path $root "backend\$($s.name)"
  $title = "$($s.name) :$($s.port)"
  $p = Start-Process powershell -WorkingDirectory $dir -WindowStyle Minimized -PassThru `
    -ArgumentList '-NoExit', '-Command', "`$host.UI.RawUI.WindowTitle='$title'; node dist/main.js"
  $pids += $p.Id
  Write-Host "started $title"
}
$p = Start-Process powershell -WorkingDirectory $web -WindowStyle Minimized -PassThru `
  -ArgumentList '-NoExit', '-Command', "`$host.UI.RawUI.WindowTitle='website :3100'; npm run dev"
$pids += $p.Id
Write-Host 'started website :3100'
$pids | Set-Content $pidFile

# 3. Wait until every port answers
Write-Host "`nWaiting for everything to answer (up to 2 minutes)..."
$all = $services + @(@{ name = 'website'; port = 3100 })
$deadline = (Get-Date).AddMinutes(2)
$pending = $all
while ($pending.Count -gt 0 -and (Get-Date) -lt $deadline) {
  Start-Sleep -Seconds 3
  $pending = @($pending | Where-Object {
    -not (Test-NetConnection -ComputerName localhost -Port $_.port -InformationLevel Quiet -WarningAction SilentlyContinue)
  })
}
foreach ($s in $all) {
  $up = Test-NetConnection -ComputerName localhost -Port $s.port -InformationLevel Quiet -WarningAction SilentlyContinue
  Write-Host ("{0,-22} {1,5}  {2}" -f $s.name, $s.port, $(if ($up) { 'UP' } else { 'NOT RUNNING - open its window to see the error' }))
}
Write-Host "`nWebsite: http://localhost:3100   Gateway: http://localhost:8080"
