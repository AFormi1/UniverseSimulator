$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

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
