/**
 * Fichier : ReleaseSigningGradle.test.ts
 * Rôle : tests de l'ajout de la signature personnelle dans android/app/build.gradle.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import ReleaseSigning from '../plugins/ReleaseSigningGradle.js';

const { addReleaseSigning, SIGNING_MARKER } = ReleaseSigning;
const GRADLE = 'android {\n    buildTypes {\n        release {\n            signingConfig signingConfigs.debug\n        }\n    }\n}\n';

test('ajoute la configuration de signature à la fin du fichier', () => {
  const result = addReleaseSigning(GRADLE);
  assert.ok(result.startsWith(GRADLE));
  assert.ok(result.includes(SIGNING_MARKER));
  assert.ok(result.includes('signingConfig signingConfigs.frigappRelease'));
  assert.ok(result.includes('.frigapp'));
});

test('ne l ajoute pas deux fois', () => {
  const once = addReleaseSigning(GRADLE);
  assert.equal(addReleaseSigning(once), once);
});

test('aucun mot de passe écrit dans le fichier', () => {
  assert.ok(!/storePassword\s+['"]/.test(addReleaseSigning(GRADLE)));
});
