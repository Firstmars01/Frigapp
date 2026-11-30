/**
 * Fichier : RecipeScaling.test.ts
 * Rôle : tests de l'adaptation des quantités d'une recette au nombre de personnes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RecipeIngredient } from '@/types/Recipe';
import { clampServings, scaleIngredients } from '@/utils/RecipeScaling';

/**
 * Crée un ingrédient de test.
 * @param quantityUsed quantité
 * @param unit unité
 * @returns ingrédient
 */
function ing(quantityUsed: number, unit: string): RecipeIngredient {
  return { itemId: 1, name: 'x', quantityUsed, unit };
}

test('même nombre de personnes : quantités inchangées', () => {
  assert.equal(scaleIngredients([ing(0.333, 'kg')], 2, 2)[0]?.quantityUsed, 0.333);
});

test('grammes et millilitres : arrondis au gramme', () => {
  assert.equal(scaleIngredients([ing(200, 'g')], 2, 3)[0]?.quantityUsed, 300);
  assert.equal(scaleIngredients([ing(100, 'ml')], 3, 2)[0]?.quantityUsed, 67);
});

test('kilos, litres, centilitres : 2 décimales', () => {
  assert.equal(scaleIngredients([ing(0.25, 'kg')], 2, 3)[0]?.quantityUsed, 0.38);
});

test('unités, pincées et cuillères : au demi près, jamais moins d un demi', () => {
  assert.equal(scaleIngredients([ing(3, 'unité')], 2, 1)[0]?.quantityUsed, 1.5);
  assert.equal(scaleIngredients([ing(1, 'c. à s.')], 4, 1)[0]?.quantityUsed, 0.5);
  assert.equal(scaleIngredients([ing(2, 'c. à c.')], 2, 5)[0]?.quantityUsed, 5);
});

test('ingrédient sans dose (à volonté) : reste sans dose', () => {
  assert.equal(scaleIngredients([ing(0, 'pincée')], 1, 3)[0]?.quantityUsed, 0);
});

test('ne modifie pas la recette d origine', () => {
  const original = [ing(200, 'g')];
  scaleIngredients(original, 2, 4);
  assert.equal(original[0]?.quantityUsed, 200);
});

test('nombre de personnes ramené entre 1 et 12', () => {
  assert.equal(clampServings(undefined), 2);
  assert.equal(clampServings('abc'), 2);
  assert.equal(clampServings(0), 1);
  assert.equal(clampServings(40), 12);
  assert.equal(clampServings(3.6), 4);
});
