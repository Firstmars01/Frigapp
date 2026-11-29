<#
  Fichier : BuildApk.ps1
  Rôle : compile l'APK release sur ton PC, rapidement grâce aux caches (1 à 3 min après le premier
  build), augmente la version automatiquement et dépose l'APK dans release\ : il suffit ensuite de
  committer et pusher pour que GitHub crée la Release.
  Utilisation : npm run apk            (build normal)
                npm run apk -- -Clean  (régénère tout le projet Android, après ajout d'une librairie native)
#>
param(
    [switch]$Clean
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'AndroidTools.ps1')

$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$SigningProperties = Join-Path $env:USERPROFILE '.frigapp\signing.properties'
$AppJson = Join-Path $ProjectRoot 'app.json'
$ApkOutput = 'android\app\build\outputs\apk\release\app-release.apk'
# Repère écrit après un prebuild réussi : sans lui, le dossier android\ est régénéré entièrement
$PrebuildMarker = 'android\.frigapp-prebuild-ok'
# Au-delà, Windows peut refuser les chemins des fichiers C++ générés
$MaxRootLength = 30

<#
  .SYNOPSIS Prévient si le dossier du projet risque de bloquer le build (chemin long, Documents).
#>
function Test-ProjectLocation {
    if ($ProjectRoot.Length -gt $MaxRootLength) {
        Write-Host "Attention : chemin long ($ProjectRoot). En cas d'erreur 'path too long', déplace le projet dans C:\dev\Frigapp." -ForegroundColor Yellow
    }
    if ($ProjectRoot -like "$env:USERPROFILE\Documents*" -or $ProjectRoot -like '*OneDrive*') {
        Write-Host 'Attention : Documents ou OneDrive peuvent bloquer npm et Gradle. Emplacement conseillé : C:\dev\Frigapp.' -ForegroundColor Yellow
    }
}

if (-not (Test-Path $SigningProperties)) {
    throw "Clé de signature absente. Lance d'abord : npm run signing:create"
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js introuvable : installe Node 22 ou plus.' }

$env:JAVA_HOME = Get-JavaHome
$env:ANDROID_HOME = Get-AndroidSdk

# La compilation C++ de React Native produit des chemins de plus de 260 caractères
if (-not (Test-LongPathsEnabled)) {
    throw @"
Les chemins longs sont désactivés dans Windows. Ouvre PowerShell EN ADMINISTRATEUR et lance :
  New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1 -PropertyType DWORD -Force
Puis redémarre le PC et relance npm run apk.
"@
}
$CMakeDir = Get-LongPathCMake $env:ANDROID_HOME
if (-not $CMakeDir) {
    throw @"
Aucune version de CMake compatible avec les chemins longs (ninja 1.12 ou plus) dans le SDK.
Android Studio > Settings > Languages & Frameworks > Android SDK > onglet SDK Tools :
coche 'Show Package Details', puis sous CMake coche la version la plus récente (3.31 ou plus), Apply.
Relance ensuite npm run apk.
"@
}
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
# Mode non interactif pour expo prebuild
$env:CI = '1'

Test-ProjectLocation
$OriginalAppJson = [IO.File]::ReadAllText($AppJson)
$Succeeded = $false
$Timer = [Diagnostics.Stopwatch]::StartNew()
try {
    Set-Location $ProjectRoot

    Write-Step 'Nouvelle version'
    $Version = (& node scripts/VersionBump.mjs app.json)
    if ($LASTEXITCODE -ne 0) { throw 'Échec : augmentation de la version.' }
    Write-Host "Version $Version"

    if (-not (Test-Path 'node_modules')) {
        Write-Step 'Installation des dépendances (première fois)'
        Invoke-Checked 'npm ci' { npm ci }
    }

    Write-Step 'Préparation du projet Android'
    $PrebuildArgs = @('expo', 'prebuild', '--platform', 'android', '--no-install')
    if ($Clean -or -not (Test-Path $PrebuildMarker)) { $PrebuildArgs += '--clean' }
    Invoke-Checked 'expo prebuild' { npx @PrebuildArgs }
    Set-Content -Path $PrebuildMarker -Value 'ok'
    # Indique à Gradle le SDK et la version de CMake à utiliser (fichier local, ignoré par Git)
    $LocalProperties = @(
        "sdk.dir=$($env:ANDROID_HOME.Replace('\', '/'))",
        "cmake.dir=$($CMakeDir.Replace('\', '/'))"
    ) -join "`n"
    [IO.File]::WriteAllText((Join-Path $ProjectRoot 'android\local.properties'), "$LocalProperties`n", (New-Object Text.UTF8Encoding $false))
    Write-Host "CMake utilisé : $CMakeDir"

    Write-Step 'Compilation (les builds suivants réutilisent le cache)'
    Set-Location 'android'
    Invoke-Checked 'compilation Gradle' {
        .\gradlew.bat assembleRelease '-PreactNativeArchitectures=arm64-v8a' '--build-cache' '--parallel' `
            '-Dorg.gradle.jvmargs=-Xmx6g -XX:MaxMetaspaceSize=1g -Dfile.encoding=UTF-8'
    }
    Set-Location $ProjectRoot

    Write-Step "Dépôt de l'APK dans release\"
    New-Item -ItemType Directory -Path 'release' -Force | Out-Null
    # Un seul APK dans release\ : l'ancien est remplacé
    Get-ChildItem 'release' -Filter '*.apk' | Remove-Item
    Copy-Item $ApkOutput "release\Frigapp-$Version.apk"
    $Succeeded = $true
}
finally {
    Set-Location $ProjectRoot
    # Build raté : la version n'est pas consommée
    if (-not $Succeeded) { [IO.File]::WriteAllText($AppJson, $OriginalAppJson, (New-Object Text.UTF8Encoding $false)) }
}

Write-Host ''
Write-Host "APK prêt en $([int]$Timer.Elapsed.TotalMinutes) min : release\Frigapp-$Version.apk" -ForegroundColor Green
Write-Host 'Pour publier la Release GitHub :'
Write-Host "  git add -A ; git commit -m `"Version $Version`" ; git push"
