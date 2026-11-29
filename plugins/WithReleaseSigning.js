/**
 * Fichier : WithReleaseSigning.js
 * Rôle : plugin Expo appliqué par "expo prebuild" : ajoute la signature avec la clé
 * personnelle dans le projet Android généré (voir ReleaseSigningGradle.js).
 */
const { withAppBuildGradle } = require('expo/config-plugins');
const { addReleaseSigning } = require('./ReleaseSigningGradle');

/**
 * Modifie android/app/build.gradle lors du prebuild.
 * @param {object} config configuration Expo
 * @returns {object} configuration avec la modification enregistrée
 */
module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('WithReleaseSigning : build.gradle au format Groovy attendu.');
    }
    mod.modResults.contents = addReleaseSigning(mod.modResults.contents);
    return mod;
  });
};
