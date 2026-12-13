# IRIS智慧農法：產生 GitHub Pages 發布資料夾
# 用法（在 PowerShell 執行）：
#   & "C:\game2b\期末專案\design\deploy\build_site.ps1"
# 會把遊戲需要的檔案複製到 C:\game2b\期末專案\github-pages\（每次重建前會清空）。
# 之後把這個資料夾「裡面的全部檔案」上傳到 GitHub 儲存庫，見 design\10-github-pages.md。

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)        # C:\game2b\期末專案
$src  = Join-Path $root 'design\prototype'
$out  = Join-Path $root 'github-pages'

# 只放遊戲執行需要的檔案（不含後台程式、設計文件、Blender 原始檔）
$files = @(
  'index.html', 'level1.html', 'level2.html', 'level3.html', 'level4.html', 'level5.html', 'level6.html', 'level7.html', 'level8.html', 'test.html',
  'css\game.css',
  'js\audio.js', 'js\config.js', 'js\core.js', 'js\level1.js', 'js\level2.js', 'js\level3.js', 'js\level4.js', 'js\level5.js', 'js\level6.js', 'js\level7.js', 'js\level8.js', 'js\scaffold.js',
  'js\store.js', 'js\telemetry.js', 'js\test.js', 'js\tests.js',
  'assets\hub_bg.jpg', 'assets\terrace_env.glb', 'assets\slope_env.glb', 'assets\workshop_env.glb', 'assets\market_env.glb', 'assets\beauty_env.glb'
)
foreach ($p in 'front', 'walk1', 'walk2', 'walk3', 'observe', 'jump', 'wave', 'pick') { $files += "assets\farmer_$p.png" }

if (Test-Path $out) { Remove-Item $out -Recurse -Force -Confirm:$false }
New-Item -ItemType Directory -Force $out | Out-Null
foreach ($f in $files) {
  $from = Join-Path $src $f
  if (-not (Test-Path $from)) { throw "找不到檔案：$from" }
  $to = Join-Path $out $f
  New-Item -ItemType Directory -Force (Split-Path $to) | Out-Null
  Copy-Item $from $to
}
Copy-Item (Join-Path $PSScriptRoot 'README.md') (Join-Path $out 'README.md')
# .nojekyll：讓 GitHub Pages 原樣提供檔案，不做 Jekyll 轉換
[IO.File]::WriteAllText((Join-Path $out '.nojekyll'), '')

$cfg = [IO.File]::ReadAllText((Join-Path $out 'js\config.js'), [Text.Encoding]::UTF8)
$ep = [regex]::Match($cfg, "endpoint:\s*'([^']*)'").Groups[1].Value
$n = (Get-ChildItem $out -Recurse -File -Force).Count
$kb = [math]::Round(((Get-ChildItem $out -Recurse -File -Force | Measure-Object Length -Sum).Sum) / 1KB)
Write-Output "完成：$out（$n 個檔案，共 $kb KB）"
if ($ep) { Write-Output "收件網址：$ep" } else { Write-Output '注意：js\config.js 的 endpoint 是空的，作答只會存在學生的裝置上（不會傳到老師的試算表）。' }
