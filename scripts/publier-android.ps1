<#
  Publie une nouvelle version de l'application Android.

  - Les APK vont dans une version (release) du dépôt public
    github.com/BosseKing/synerzam-android : le lien « latest » de la page
    https://synerzam.vercel.app/application mène toujours à la dernière.
  - La fiche version.json va sur https://synerzam.web.app (Firebase Hosting,
    hébergement seul) : l'application la lit pour proposer la mise à jour.

  Avant de lancer : augmenter `version:` dans mobile/pubspec.yaml (par exemple
  1.0.1+2 -> 1.0.2+3) et reporter les deux valeurs dans AppConfig
  (appVersion, buildNumber) ; un test mobile vérifie qu'elles concordent.

  Prérequis, une fois pour toutes : GitHub CLI connecté (gh auth login).

  Exemple :
    powershell -ExecutionPolicy Bypass -File scripts\publier-android.ps1 -Notes "Recherche plus rapide."
  -SkipBuild réutilise les APK du dernier build, sans reconstruire.
#>
param(
  [string]$Notes = '',
  [switch]$SkipBuild,
  [string]$Repository = 'BosseKing/synerzam-android',
  [string]$Account = 'sahelsoftedge@gmail.com',
  [string]$Project = 'studnet-99cac'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$mobile = Join-Path $root 'mobile'
$dist = Join-Path $root 'distribution'
$manifestUrl = 'https://synerzam.web.app/version.json'

# GitHub CLI : dans le PATH, installé pour tous, ou version portable de l'utilisateur
$gh = (Get-Command gh -ErrorAction SilentlyContinue).Source
foreach ($candidate in @("$env:ProgramFiles\GitHub CLI\gh.exe", "$env:LOCALAPPDATA\Programs\GitHubCLI\bin\gh.exe")) {
  if (-not $gh -and (Test-Path $candidate)) { $gh = $candidate }
}
if (-not $gh) { throw 'GitHub CLI absent : installez-le (github.com/cli/cli), puis gh auth login.' }

# Version lue dans pubspec.yaml, recoupée avec AppConfig
$match = Select-String -Path (Join-Path $mobile 'pubspec.yaml') -Pattern '^version:\s*([^+\s]+)\+(\d+)' | Select-Object -First 1
if (-not $match) { throw 'Version introuvable dans pubspec.yaml' }
$version = $match.Matches[0].Groups[1].Value
$build = [int]$match.Matches[0].Groups[2].Value
$config = Get-Content (Join-Path $mobile 'lib\app\config\app_config.dart') -Raw
if ($config -notmatch "appVersion = '$([regex]::Escape($version))'" -or $config -notmatch "buildNumber = $build;") {
  throw "AppConfig (appVersion, buildNumber) ne correspond pas à pubspec.yaml ($version+$build)."
}

# Sans la clé de publication, les téléphones refuseraient la mise à jour.
if (-not (Test-Path (Join-Path $mobile 'android\key.properties'))) {
  throw 'mobile\android\key.properties absent : la clé de publication est nécessaire.'
}

# Ce qui est déjà en ligne : on ne republie pas un même numéro de build.
try { $online = Invoke-RestMethod -Uri $manifestUrl -Headers @{ 'Cache-Control' = 'no-cache' } -TimeoutSec 30 } catch { $online = $null }
if ($online -and [int]$online.build -ge $build) {
  throw "Le build $build n'est pas plus récent que celui en ligne ($($online.build)). Augmentez la version."
}

$out = Join-Path $mobile 'build\app\outputs\flutter-apk'
if (-not $SkipBuild) {
  Write-Host "Build de SynerZam $version ($build)..."
  Push-Location $mobile
  try {
    flutter build apk --release --split-per-abi --target-platform android-arm,android-arm64
    if ($LASTEXITCODE -ne 0) { throw 'Le build a échoué.' }
  } finally {
    Pop-Location
  }
}

New-Item -ItemType Directory -Force $dist | Out-Null
$recent = Join-Path $dist 'synerzam.apk'
$legacy = Join-Path $dist 'synerzam-anciens.apk'
Copy-Item (Join-Path $out 'app-arm64-v8a-release.apk') $recent -Force
Copy-Item (Join-Path $out 'app-armeabi-v7a-release.apk') $legacy -Force

# 1. Les APK d'abord : l'avis de mise à jour ne doit pas précéder le fichier.
$tag = "v$version"
$releaseNotes = if ($Notes) { $Notes } else { "SynerZam $version" }
Write-Host "Version $tag sur github.com/$Repository..."
& $gh release create $tag $recent $legacy --repo $Repository --title "SynerZam $version" --notes $releaseNotes
if ($LASTEXITCODE -ne 0) { throw 'La création de la version GitHub a échoué.' }

# 2. La fiche, en UTF-8 sans BOM (le BOM gênerait sa lecture par l'application).
$base = "https://github.com/$Repository/releases/download/$tag"
$manifest = [ordered]@{
  version = $version
  build   = $build
  date    = (Get-Date -Format 'yyyy-MM-dd')
  notes   = $Notes
  url     = 'https://synerzam.vercel.app/application'
  files   = [ordered]@{
    recent = [ordered]@{ name = 'synerzam.apk'; size = (Get-Item $recent).Length; url = "$base/synerzam.apk" }
    legacy = [ordered]@{ name = 'synerzam-anciens.apk'; size = (Get-Item $legacy).Length; url = "$base/synerzam-anciens.apk" }
  }
}
[System.IO.File]::WriteAllText((Join-Path $dist 'version.json'), ($manifest | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding $false))

Write-Host 'Fiche de version sur synerzam.web.app...'
Push-Location $root
try {
  firebase deploy --only hosting --project $Project --account $Account --non-interactive
  if ($LASTEXITCODE -ne 0) { throw 'La mise en ligne de la fiche a échoué.' }
} finally {
  Pop-Location
}

Write-Host "SynerZam $version est en ligne : https://synerzam.vercel.app/application"
