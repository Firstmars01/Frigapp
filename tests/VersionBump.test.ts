/**
 * Fichier : VersionBump.test.ts
 * Rôle : tests de l'augmentation automatique du numéro de version (app.json).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bumpVersion } from '../scripts/VersionBump.mjs';

const CONFIG = { expo: { name: 'Frigapp', version: '1.0.9', android: { package: 'com.frigapp.app', versionCode: 9 } } };

test('augmente le dernier chiffre et le versionCode', () => {
  const next = bumpVersion(CONFIG);
  assert.equal(next.expo.version, '1.0.10');
  assert.equal(next.expo.android.versionCode, 10);
});

test('ne modifie pas la configuration d origine et garde le reste', () => {
  const next = bumpVersion(CONFIG);
  assert.equal(CONFIG.expo.version, '1.0.9');
  assert.equal(next.expo.android.package, 'com.frigapp.app');
});

test('versionCode absent : démarre à 1', () => {
  assert.equal(bumpVersion({ expo: { version: '1.0.0', android: {} } }).expo.android.versionCode, 1);
});

test('version mal formée : refusée', () => {
  assert.throws(() => bumpVersion({ expo: { version: 'abc', android: {} } }), /version/i);
});
