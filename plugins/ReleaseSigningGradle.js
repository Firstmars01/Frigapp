/**
 * Fichier : ReleaseSigningGradle.js
 * Rôle : texte Gradle ajouté à android/app/build.gradle pour signer l'APK release avec la clé
 * personnelle. La clé et ses mots de passe restent sur le PC, dans %USERPROFILE%\.frigapp\
 * (jamais dans le dépôt). Sans clé, un build release échoue au lieu de signer avec la clé de debug.
 */

// Repère permettant de ne jamais ajouter le bloc deux fois
const SIGNING_MARKER = '// frigapp-release-signing';

const SIGNING_BLOCK = `
${SIGNING_MARKER} (ajouté par plugins/WithReleaseSigning.js)
def frigappSigningFile = new File(System.getProperty("user.home"), ".frigapp/signing.properties")
def frigappWantsRelease = gradle.startParameter.taskNames.any { it.toLowerCase().contains("release") }
if (frigappSigningFile.exists()) {
    def frigappSigning = new Properties()
    frigappSigningFile.withInputStream { frigappSigning.load(it) }
    android {
        signingConfigs {
            frigappRelease {
                storeFile new File(frigappSigning.getProperty("storeFile"))
                storePassword frigappSigning.getProperty("storePassword")
                keyAlias frigappSigning.getProperty("keyAlias")
                keyPassword frigappSigning.getProperty("keyPassword")
            }
        }
        buildTypes {
            release {
                signingConfig signingConfigs.frigappRelease
            }
        }
    }
} else if (frigappWantsRelease) {
    throw new GradleException("Clé de signature introuvable. Lance d'abord scripts\\\\CreateSigningKey.ps1")
}
`;

/**
 * Ajoute la signature personnelle à la fin du build.gradle (une seule fois).
 * @param {string} contents contenu actuel de android/app/build.gradle
 * @returns {string} contenu modifié
 */
function addReleaseSigning(contents) {
  if (contents.includes(SIGNING_MARKER)) return contents;
  return `${contents.trimEnd()}\n${SIGNING_BLOCK}`;
}

module.exports = { addReleaseSigning, SIGNING_MARKER };
