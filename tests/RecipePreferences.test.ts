/**
 * Fichier : RecipePreferences.test.ts
 * Rôle : tests de la lecture des réglages de recettes (ustensiles cochés, personnes par défaut).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseServingsSetting, parseUtensils, serializeUtensils } from '@/utils/RecipePreferences';

test('ustensiles : seuls les ustensiles connus sont gardés, sans doublon', () => {
  assert.deepEqual(parseUtensils('["four","fusil","four","wok"]'), ['four', 'wok']);
});

test('ustensiles : réglage absent ou corrompu = aucun', () => {
  assert.deepEqual(parseUtensils(null), []);
  assert.deepEqual(parseUtensils('{pas du json'), []);
  assert.deepEqual(parseUtensils('{"four":true}'), []);
});

test('ustensiles : aller-retour', () => {
  assert.deepEqual(parseUtensils(serializeUtensils(['poele', 'four'])), ['poele', 'four']);
});

test('personnes par défaut : 2 si absent ou invalide', () => {
  assert.equal(parseServingsSetting(null), 2);
  assert.equal(parseServingsSetting('5'), 5);
  assert.equal(parseServingsSetting('99'), 12);
});
