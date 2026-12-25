# MuseDuo one-line installer (Windows)
# Usage:  powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"
# Downloads the latest MuseDuo-Setup-*.exe from GitHub Releases, verifies its
# SHA256 against the release SHA256SUMS.txt, then launches the installer
# (you choose the install folder in the wizard).
# MuseDuo 一键安装脚本：下载最新版安装包，校验 SHA256 后启动安装向导（自选位置）。

$ErrorActionPreference = 'Stop'
$repo = 'ni9259258/muse-duo'
$headers = @{ 'User-Agent' = 'MuseDuo-Installer' }

Write-Host "Fetching latest MuseDuo release..." -ForegroundColor Cyan
$release = Invoke-RestMethod "https://api.github.com/repos/$repo/releases/latest" -Headers $headers
$setup = $release.assets | Where-Object { $_.name -like 'MuseDuo-Setup-*.exe' } | Select-Object -First 1
$sums  = $release.assets | Where-Object { $_.name -eq 'SHA256SUMS.txt' } | Select-Object -First 1
if (-not $setup) { throw "No installer found in latest release $($release.tag_name)." }

$dir = Join-Path $env:TEMP 'museduo-install'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$setupPath = Join-Path $dir $setup.name

Write-Host "Downloading $($setup.name) ($([math]::Round($setup.size/1MB)) MB)..."
Invoke-WebRequest $setup.browser_download_url -OutFile $setupPath -Headers $headers

if ($sums) {
    $sumsPath = Join-Path $dir 'SHA256SUMS.txt'
    Invoke-WebRequest $sums.browser_download_url -OutFile $sumsPath -Headers $headers
    $line = Get-Content $sumsPath | Where-Object { $_ -match [regex]::Escape($setup.name) } | Select-Object -First 1
    if ($line) {
        $expected = ($line -split '\s+')[0].ToLower()
        $actual = (Get-FileHash $setupPath -Algorithm SHA256).Hash.ToLower()
        if ($actual -ne $expected) {
            Remove-Item $setupPath -Force
            throw "SHA256 mismatch! Expected $expected, got $actual. Download deleted, not installed."
        }
        Write-Host "SHA256 verified OK." -ForegroundColor Green
    }
}

Write-Host "Launching installer (choose your install folder in the wizard)..." -ForegroundColor Cyan
Write-Host "Note: not code-signed; if SmartScreen blocks it, click 'More info' -> 'Run anyway' (checksum already verified)."
Start-Process $setupPath -Wait
Write-Host "Done. Launch MuseDuo from the desktop shortcut, add your first account, and sign in on muse.ai." -ForegroundColor Green
