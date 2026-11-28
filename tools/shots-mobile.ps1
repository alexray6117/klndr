# Capture mobile/tablet screenshots for a given theme via the seed page.
param(
  [string]$Theme = 'light',
  [int]$Width = 390,
  [int]$Height = 844,
  [string]$Pages = 'index.html'
)

$ErrorActionPreference = 'Continue'
$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$root = 'C:\WORK\klndr'
$outDir = Join-Path $root '.shots'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

foreach ($page in $Pages.Split(',')) {
  $page = $page.Trim()
  $tag = [IO.Path]::GetFileNameWithoutExtension($page)
  $profile = Join-Path $root ".edge-mob-$Theme-$tag-$Width"
  $shot = Join-Path $outDir "$tag-$Theme-$Width.png"
  New-Item -ItemType Directory -Force -Path $profile | Out-Null
  if (Test-Path -LiteralPath $shot) { Remove-Item -LiteralPath $shot -Force }
  $url = "http://127.0.0.1:4173/tools/seed-theme.html?theme=$Theme&to=$page"
  & $edge --headless --no-sandbox --disable-gpu --hide-scrollbars `
    --user-data-dir="$profile" --window-size="$Width,$Height" --virtual-time-budget=9000 `
    --screenshot="$shot" $url 2>$null | Out-Null
  if (Test-Path -LiteralPath $shot) {
    Write-Output ("OK   {0,-14} {1,4}px  {2,8} bytes" -f $tag, $Width, (Get-Item -LiteralPath $shot).Length)
  } else {
    Write-Output ("FAIL {0} @ {1}" -f $tag, $Width)
  }
  Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction SilentlyContinue
}
