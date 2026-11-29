<#
  Fichier : AndroidTools.ps1
  Rôle : fonctions partagées par les scripts de build : trouver Java et le SDK Android
  installés avec Android Studio, lancer une commande en vérifiant son code de retour.
#>

<#
  .SYNOPSIS Trouve le dossier Java (JDK 17 fourni avec Android Studio).
  .OUTPUTS Chemin du JDK.
#>
function Get-JavaHome {
    $candidates = @(
        $env:JAVA_HOME,
        (Join-Path $env:ProgramFiles 'Android\Android Studio\jbr'),
        (Join-Path $env:LOCALAPPDATA 'Programs\Android Studio\jbr')
    )
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path (Join-Path $candidate 'bin\java.exe'))) { return $candidate }
    }
    throw "Java introuvable. Installe Android Studio ou définis la variable JAVA_HOME."
}

<#
  .SYNOPSIS Trouve le SDK Android (installé par le SDK Manager d'Android Studio).
  .OUTPUTS Chemin du SDK.
#>
function Get-AndroidSdk {
    $candidates = @($env:ANDROID_HOME, $env:ANDROID_SDK_ROOT, (Join-Path $env:LOCALAPPDATA 'Android\Sdk'))
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path (Join-Path $candidate 'platforms'))) { return $candidate }
    }
    throw "SDK Android introuvable. Ouvre Android Studio > SDK Manager et installe un Android SDK Platform."
}

<#
  .SYNOPSIS Indique si Windows accepte les chemins de plus de 260 caractères (réglage LongPathsEnabled).
  .OUTPUTS Vrai si activé.
#>
function Test-LongPathsEnabled {
    $key = Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -ErrorAction SilentlyContinue
    return ($null -ne $key) -and ($key.LongPathsEnabled -eq 1)
}

<#
  .SYNOPSIS Trouve dans le SDK une version de CMake dont l'outil ninja gère les chemins longs (ninja 1.12 ou plus).
  .PARAMETER Sdk dossier du SDK Android
  .OUTPUTS Dossier de CMake, ou $null si aucune version ne convient.
#>
function Get-LongPathCMake {
    param([string]$Sdk)
    $root = Join-Path $Sdk 'cmake'
    if (-not (Test-Path $root)) { return $null }
    $candidates = Get-ChildItem $root -Directory |
        Where-Object { $_.Name -match '^\d+(\.\d+)+$' } |
        Sort-Object { [version]$_.Name } -Descending
    foreach ($candidate in $candidates) {
        $ninja = Join-Path $candidate.FullName 'bin\ninja.exe'
        if (-not (Test-Path $ninja)) { continue }
        $ninjaVersion = (& $ninja --version 2>$null | Select-Object -First 1)
        if ($ninjaVersion -match '^(\d+\.\d+)' -and [version]$Matches[1] -ge [version]'1.12') { return $candidate.FullName }
    }
    return $null
}

<#
  .SYNOPSIS Lance une commande externe et s'arrête si elle échoue.
  .PARAMETER Description texte affiché en cas d'échec
  .PARAMETER Command commande à lancer (bloc de script)
#>
function Invoke-Checked {
    param([string]$Description, [scriptblock]$Command)
    & $Command
    if ($LASTEXITCODE -ne 0) { throw "Échec : $Description (code $LASTEXITCODE)." }
}

<#
  .SYNOPSIS Affiche une étape du build en couleur.
  .PARAMETER Message texte de l'étape
#>
function Write-Step {
    param([string]$Message)
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}
