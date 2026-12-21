# Stops everything start-all.ps1 started (and only that).
$pidFile = Join-Path $env:TEMP 'learning-platform-pids.txt'
if (-not (Test-Path $pidFile)) { Write-Host 'Nothing to stop (start-all.ps1 has not been run).'; exit }
foreach ($id in Get-Content $pidFile) {
  # /T also stops the node process running inside each window
  taskkill /PID $id /T /F 2>$null | Out-Null
}
Remove-Item $pidFile
Write-Host 'Stopped all services and the website.'
