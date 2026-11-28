# Capture light-theme screenshots by seeding the stored theme before load.
# Edge's --screenshot cannot run JS, so the theme is forced via a query
# parameter that theme-init.js understands only in this local test harness.
param(
  [string]$Label = 'light',
  [string]$Pages = 'home,moon,storms,tips,about,contacts',
  [int]$Width = 1440,
  [int]$Height = 1100
)

$ErrorActionPreference = 'Continue'
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$root = 'C:\WORK\klndr'
$outDir = Join-Path $root '.shots'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$map = @{
  home = 'index.html'; moon = 'moon.html'; storms = 'storms.html'
  tips = 'tips.html'; about = 'about.html'; contacts = 'contacts.html'
}

foreach ($name in $Pages.Split(',')) {
  $name = $name.Trim()
  if (-not $map.ContainsKey($name)) { continue }
  $profile = Join-Path $root ".edge-$Label-$name"
  $shot = Join-Path $outDir "$name-$Label.png"
  New-Item -ItemType Directory -Force -Path $profile | Out-Null
  $url = "http://127.0.0.1:4173/tools/seed-theme.html?theme=$Label&to=$($map[$name])"
  if (Test-Path -LiteralPath $shot) { Remove-Item -LiteralPath $shot -Force }
  & $edge --headless --no-sandbox --disable-gpu --hide-scrollbars `
    --user-data-dir="$profile" --window-size="$Width,$Height" --virtual-time-budget=9000 `
    --screenshot="$shot" $url 2>$null | Out-Null
  if (Test-Path -LiteralPath $shot) {
    Write-Output ("OK   {0,-9} {1,8} bytes" -f $name, (Get-Item -LiteralPath $shot).Length)
  } else {
    Write-Output ("FAIL {0}" -f $name)
  }
  Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction SilentlyContinue
}
