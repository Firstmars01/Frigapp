/**
 * Fichier : UnitConversion.test.ts
 * Rôle : tests des conversions d'unités, cuillères comprises (unités de recette).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convertQuantity, normalizeRecipeUnit } from '@/utils/UnitConversion';

test('reconnaît les cuillères sous leurs différentes écritures', () => {
  for (const raw of ['c. à s.', 'cuillère à soupe', 'cuillères à soupe', 'CAS', 'c.à.s', 'cs']) assert.equal(normalizeRecipeUnit(raw), 'c. à s.');
  for (const raw of ['c. à c.', 'cuillère à café', 'cac', 'c.à.c', 'cc']) assert.equal(normalizeRecipeUnit(raw), 'c. à c.');
  assert.equal(normalizeRecipeUnit('grammes'), 'g');
  assert.equal(normalizeRecipeUnit('bidon'), null);
});

test('convertit les cuillères en grammes (épices) et en volume (liquides)', () => {
  assert.equal(convertQuantity(2, 'c. à s.', 'g'), 12);
  assert.equal(convertQuantity(3, 'c. à c.', 'g'), 6);
  assert.equal(convertQuantity(1, 'c. à c.', 'cl'), 0.5);
  assert.equal(convertQuantity(2, 'cuillère à soupe', 'ml'), 30);
});

test('cuillère vers unité ou pincée : incompatible', () => {
  assert.equal(convertQuantity(1, 'c. à s.', 'unité'), null);
  assert.equal(convertQuantity(1, 'c. à s.', 'pincée'), null);
});

test('conversions existantes inchangées', () => {
  assert.equal(convertQuantity(0.3, 'kg', 'g'), 300);
  assert.equal(convertQuantity(25, 'cl', 'L'), 0.25);
});
