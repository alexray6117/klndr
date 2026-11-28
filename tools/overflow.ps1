# Check narrow-viewport overflow for a theme, using the iframe probe.
param(
  [string]$Theme = 'light',
  [int[]]$Widths = @(320, 360, 390, 430),
  [string]$Pages = 'index.html,moon.html,storms.html,tips.html,about.html,contacts.html'
)

$ErrorActionPreference = 'Continue'
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$root = 'C:\WORK\klndr'

foreach ($w in $Widths) {
  $profile = Join-Path $root ".edge-ovf-w$w"
  New-Item -ItemType Directory -Force -Path $profile | Out-Null
  $url = "http://127.0.0.1:4173/tools/overflow.html?theme=$Theme&w=$w&pages=$Pages"
  $dom = & $edge --headless --no-sandbox --disable-gpu --user-data-dir="$profile" `
    --window-size=1200,1000 --virtual-time-budget=30000 --dump-dom $url 2>$null
  Start-Sleep -Milliseconds 500
  Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction SilentlyContinue

  $body = ($dom -join "`n")
  if ($body -match '(?s)<pre id="report">(.*?)</pre>') {
    $lines = @($Matches[1].Trim() -split "`n" | Where-Object { $_.Trim() -and $_ -notmatch '^pending$' })
    Write-Output "WIDTH $w ($Theme):"
    foreach ($line in $lines) {
      if ($line -match 'overflow=(-?\d+)') {
        $flag = if ([int]$Matches[1] -gt 1) { '  <-- OVERFLOW' } else { '' }
        Write-Output ("   " + $line + $flag)
      } else {
        Write-Output ("   " + $line)
      }
    }
  } else {
    Write-Output "WIDTH ${w}: probe did not report"
  }
}
