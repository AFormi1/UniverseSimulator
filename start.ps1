$ErrorActionPreference = 'Stop'
Set-Location "$PSScriptRoot\src\UniverseSimulator.Core"

# a second server would fail, so the page of the running one is opened instead
$url = 'http://localhost:5173/'
try {
    $page = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 3
    $isRunning = $page.Content.Contains('<title>Universe Simulator</title>')
} catch {
    $isRunning = $false
}
if ($isRunning) {
    Write-Host 'Der Server laeuft schon, der Browser oeffnet sich.'
    Start-Process $url
    exit 0
}

if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    Write-Host 'Node.js fehlt. Bitte zuerst installieren: https://nodejs.org'
    exit 1
}

if (-not (Test-Path 'node_modules')) {
    npm.cmd install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host 'Der Browser oeffnet sich gleich. Beenden mit Strg + C.'
npm.cmd run dev -- --open
