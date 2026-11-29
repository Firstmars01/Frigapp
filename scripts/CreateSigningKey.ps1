<#
  Fichier : CreateSigningKey.ps1
  Rôle : crée UNE FOIS la clé de signature personnelle de l'APK, rangée hors du dépôt dans
  %USERPROFILE%\.frigapp\ (clé + fichier de mots de passe, accès réservé à ton compte Windows).
  Utilisation : npm run signing:create
  IMPORTANT : sauvegarde ce dossier (clé USB, gestionnaire de mots de passe). Sans lui, tu ne
  pourras plus jamais mettre à jour l'app installée : il faudrait la désinstaller.
#>
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'AndroidTools.ps1')

$SigningDir = Join-Path $env:USERPROFILE '.frigapp'
$Keystore = Join-Path $SigningDir 'frigapp-release.keystore'
$PropertiesFile = Join-Path $SigningDir 'signing.properties'
$KeyAlias = 'frigapp'

<#
  .SYNOPSIS Convertit un texte saisi de façon masquée en texte clair (en mémoire uniquement).
  .PARAMETER Secure texte sécurisé
  .OUTPUTS Texte clair.
#>
function ConvertFrom-SecureText {
    param([Security.SecureString]$Secure)
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

<#
  .SYNOPSIS Demande le mot de passe deux fois et vérifie sa robustesse minimale.
  .OUTPUTS Mot de passe en clair.
#>
function Read-NewPassword {
    while ($true) {
        $first = ConvertFrom-SecureText (Read-Host 'Mot de passe de la clé (12 caractères minimum)' -AsSecureString)
        $second = ConvertFrom-SecureText (Read-Host 'Confirme le mot de passe' -AsSecureString)
        if ($first -ne $second) { Write-Host 'Les deux saisies sont différentes.' -ForegroundColor Yellow; continue }
        if ($first.Length -lt 12) { Write-Host 'Trop court : 12 caractères minimum.' -ForegroundColor Yellow; continue }
        if ($first -ne $first.Trim()) { Write-Host "Pas d'espace au début ni à la fin." -ForegroundColor Yellow; continue }
        return $first
    }
}

<#
  .SYNOPSIS Échappe une valeur pour un fichier .properties Java (\ et caractères non ASCII).
  .PARAMETER Value texte brut
  .OUTPUTS Texte échappé.
#>
function ConvertTo-PropertiesValue {
    param([string]$Value)
    $builder = New-Object Text.StringBuilder
    foreach ($char in $Value.ToCharArray()) {
        if ($char -eq '\') { [void]$builder.Append('\\') }
        elseif ([int]$char -gt 127) { [void]$builder.Append(('\u{0:x4}' -f [int]$char)) }
        else { [void]$builder.Append($char) }
    }
    return $builder.ToString()
}

if (Test-Path $Keystore) {
    throw "Une clé existe déjà : $Keystore. Ne la remplace pas : l'app installée ne pourrait plus être mise à jour."
}

$JavaHome = Get-JavaHome
$Keytool = Join-Path $JavaHome 'bin\keytool.exe'
$Password = Read-NewPassword

New-Item -ItemType Directory -Path $SigningDir -Force | Out-Null
# Réserve le dossier à ton seul compte Windows
Invoke-Checked 'restriction des droits du dossier' { icacls $SigningDir /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null }

# Le mot de passe passe par une variable d'environnement temporaire, pas par la ligne de commande
$env:FRIGAPP_KEY_PASSWORD = $Password
try {
    Write-Step 'Création de la clé (RSA 4096, valable environ 27 ans)'
    Invoke-Checked 'création de la clé' {
        & $Keytool -genkeypair -keystore $Keystore -storetype PKCS12 -alias $KeyAlias -keyalg RSA -keysize 4096 `
            -validity 10000 -dname 'CN=Frigapp, OU=Perso, O=Perso, C=FR' `
            -storepass:env FRIGAPP_KEY_PASSWORD -keypass:env FRIGAPP_KEY_PASSWORD
    }
}
finally {
    Remove-Item Env:FRIGAPP_KEY_PASSWORD -ErrorAction SilentlyContinue
}

$EscapedPassword = ConvertTo-PropertiesValue $Password
$Lines = @(
    "storeFile=$($Keystore.Replace('\', '/'))",
    "keyAlias=$KeyAlias",
    "storePassword=$EscapedPassword",
    "keyPassword=$EscapedPassword"
)
[IO.File]::WriteAllText($PropertiesFile, ($Lines -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))

Write-Host ''
Write-Host "Clé créée dans $SigningDir" -ForegroundColor Green
Write-Host 'SAUVEGARDE CE DOSSIER ET TON MOT DE PASSE : sans eux, plus de mise à jour possible.' -ForegroundColor Yellow
