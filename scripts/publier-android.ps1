<#
  Publie une nouvelle version de l'application Android sur
  https://synerzam.web.app, où pointe la page https://synerzam.vercel.app/application.

  Avant de lancer : augmenter `version:` dans mobile/pubspec.yaml (par exemple
  1.0.1+2 -> 1.0.2+3) et reporter les deux valeurs dans AppConfig
  (appVersion, buildNumber) ; un test mobile vérifie qu'elles concordent.

  Exemple :
    powershell -ExecutionPolicy Bypass -File scripts\publier-android.ps1 -Notes "Recherche plus rapide."

  Étapes : build des deux APK légers (arm64 et armeabi-v7a), copie sous des
  noms fixes, fiche version.json, déploiement Firebase Hosting (et rien
  d'autre : ni règles, ni index).
#>
param(
  [string]$Notes = '',
  [string]$Account = 'sahelsoftedge@gmail.com',
  [string]$Project = 'studnet-99cac'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$mobile = Join-Path $root 'mobile'
$dist = Join-Path $root 'distribution'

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

# Pas de republication d'un même numéro de build
$manifestPath = Join-Path $dist 'version.json'
if (Test-Path $manifestPath) {
  $published = Get-Content $manifestPath -Raw | ConvertFrom-Json
  if ($published.build -ge $build) {
    throw "Le build $build n'est pas plus récent que celui en ligne ($($published.build)). Augmentez la version."
  }
}

Write-Host "Build de SynerZam $version ($build)…"
Push-Location $mobile
try {
  flutter build apk --release --split-per-abi --target-platform android-arm,android-arm64
  if ($LASTEXITCODE -ne 0) { throw 'Le build a échoué.' }
} finally {
  Pop-Location
}

$out = Join-Path $mobile 'build\app\outputs\flutter-apk'
New-Item -ItemType Directory -Force $dist | Out-Null
Copy-Item (Join-Path $out 'app-arm64-v8a-release.apk') (Join-Path $dist 'synerzam.apk') -Force
Copy-Item (Join-Path $out 'app-armeabi-v7a-release.apk') (Join-Path $dist 'synerzam-anciens.apk') -Force

$manifest = [ordered]@{
  version = $version
  build   = $build
  date    = (Get-Date -Format 'yyyy-MM-dd')
  notes   = $Notes
  url     = 'https://synerzam.vercel.app/application'
  files   = [ordered]@{
    recent = [ordered]@{ name = 'synerzam.apk'; size = (Get-Item (Join-Path $dist 'synerzam.apk')).Length }
    legacy = [ordered]@{ name = 'synerzam-anciens.apk'; size = (Get-Item (Join-Path $dist 'synerzam-anciens.apk')).Length }
  }
}
# UTF-8 sans BOM : le BOM gênerait la lecture de la fiche par l'application.
[System.IO.File]::WriteAllText($manifestPath, ($manifest | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding $false))

Write-Host 'Mise en ligne sur synerzam.web.app…'
Push-Location $root
try {
  firebase deploy --only hosting --project $Project --account $Account --non-interactive
  if ($LASTEXITCODE -ne 0) { throw 'Le déploiement a échoué.' }
} finally {
  Pop-Location
}

Write-Host "SynerZam $version est en ligne : https://synerzam.vercel.app/application"
