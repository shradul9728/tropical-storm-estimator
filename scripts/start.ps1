# Start both the API server and the Next.js dashboard (Windows)
Write-Host "🌀 Starting Storm Estimator..." -ForegroundColor Cyan

$ProjectRoot = Split-Path -Parent $PSScriptRoot

# Start API in background
Write-Host "Starting API server on port 8000..." -ForegroundColor Yellow
$apiJob = Start-Job -ScriptBlock {
    param($root)
    Set-Location $root
    python -m storm_estimator.api.app
} -ArgumentList $ProjectRoot

Start-Sleep -Seconds 3

# Start dashboard in background
Write-Host "Starting dashboard on port 3000..." -ForegroundColor Yellow
$dashJob = Start-Job -ScriptBlock {
    param($root)
    Set-Location "$root\dashboard"
    pnpm dev
} -ArgumentList $ProjectRoot

Write-Host ""
Write-Host "✅ Services running:" -ForegroundColor Green
Write-Host "   API:       http://localhost:8000"
Write-Host "   API Docs:  http://localhost:8000/docs"
Write-Host "   Dashboard: http://localhost:3000"
Write-Host ""
Write-Host "Press Ctrl+C to stop. Use 'Get-Job | Stop-Job' to clean up."

try {
    while ($true) {
        Start-Sleep -Seconds 5
        $apiStatus = (Get-Job -Id $apiJob.Id).State
        $dashStatus = (Get-Job -Id $dashJob.Id).State
        if ($apiStatus -ne "Running" -or $dashStatus -ne "Running") {
            Write-Host "A service stopped. API=$apiStatus, Dashboard=$dashStatus" -ForegroundColor Red
            break
        }
    }
} finally {
    Stop-Job -Job $apiJob, $dashJob -ErrorAction SilentlyContinue
    Remove-Job -Job $apiJob, $dashJob -ErrorAction SilentlyContinue
}

