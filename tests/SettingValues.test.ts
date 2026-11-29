/**
 * Fichier : SettingValues.test.ts
 * Rôle : tests de la lecture des réglages oui/non (ex : sons activés).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseEnabledSetting, serializeEnabledSetting } from '@/utils/SettingValues';

test('réglage jamais enregistré : valeur par défaut', () => {
  assert.equal(parseEnabledSetting(null, true), true);
  assert.equal(parseEnabledSetting(null, false), false);
});

test('lit les valeurs enregistrées', () => {
  assert.equal(parseEnabledSetting('1', false), true);
  assert.equal(parseEnabledSetting('0', true), false);
});

test('valeur corrompue : valeur par défaut', () => {
  assert.equal(parseEnabledSetting('peut-être', true), true);
});

test('écrit 1 ou 0', () => {
  assert.equal(serializeEnabledSetting(true), '1');
  assert.equal(serializeEnabledSetting(false), '0');
});
