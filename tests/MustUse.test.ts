/**
 * Fichier : MustUse.test.ts
 * Rôle : tests des produits imposés avec quantité (prioritaires à la génération) :
 * disponibilité, nettoyage, validation des quantités et vérification des recettes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RecipeIngredient } from '@/types/Recipe';
import {
  defaultMustUse,
  isUsableForRecipes,
  pruneMustUse,
  resolveMustUse,
  respectsMustUse,
} from '@/utils/RecipeAvailability';
import { makeItem } from './Fixtures';

const TODAY = new Date(2026, 10, 30);
const CHICKEN = makeItem({ id: 1, name: 'Poulet', quantity: 1000, unit: 'g' });
const BUTTER = makeItem({ id: 3, name: 'Beurre', quantity: 0, unit: 'g' });
const SALT = makeItem({ id: 4, name: 'Sel', quantity: 1, unit: 'unité', isPermanent: true });

test('utilisable : en stock et non périmé, ou permanent', () => {
  assert.equal(isUsableForRecipes(makeItem({ id: 1, name: 'Lait', quantity: 1, expiryDate: '2026-12-02' }), TODAY), true);
  assert.equal(isUsableForRecipes(makeItem({ id: 2, name: 'Lait', quantity: 1, expiryDate: '2026-11-29' }), TODAY), false);
  assert.equal(isUsableForRecipes(BUTTER, TODAY), false);
  assert.equal(isUsableForRecipes(SALT, TODAY), true);
});

test('quantité proposée : tout le stock, vide pour un permanent', () => {
  assert.deepEqual(defaultMustUse(makeItem({ id: 1, name: 'Poulet', quantity: 0.75, unit: 'kg' })), { itemId: 1, quantityText: '0,75' });
  assert.deepEqual(defaultMustUse(SALT), { itemId: 4, quantityText: '' });
});

test('nettoyage : produits supprimés, épuisés ou périmés retirés et comptés', () => {
  const selections = [{ itemId: 1, quantityText: '500' }, { itemId: 3, quantityText: '1' }, { itemId: 99, quantityText: '' }];
  assert.deepEqual(pruneMustUse(selections, [CHICKEN, BUTTER], TODAY), { kept: [{ itemId: 1, quantityText: '500' }], removed: 2 });
});

test('validation : quantité lue, vide = libre, unité du produit', () => {
  assert.deepEqual(resolveMustUse([{ itemId: 1, quantityText: '1000' }, { itemId: 4, quantityText: '' }], [CHICKEN, SALT]), [
    { itemId: 1, name: 'Poulet', quantity: 1000, unit: 'g' },
    { itemId: 4, name: 'Sel', quantity: null, unit: 'unité' },
  ]);
  assert.equal(resolveMustUse([{ itemId: 1, quantityText: '0,5' }], [makeItem({ id: 1, name: 'Lait', quantity: 1, unit: 'L' })])[0]?.quantity, 0.5);
});

test('validation : plus que le stock, nulle ou illisible : refusé en nommant le produit', () => {
  assert.throws(() => resolveMustUse([{ itemId: 1, quantityText: '1200' }], [CHICKEN]), /Poulet.*1000 g/);
  assert.throws(() => resolveMustUse([{ itemId: 1, quantityText: '0' }], [CHICKEN]), /Poulet/);
  assert.throws(() => resolveMustUse([{ itemId: 1, quantityText: 'beaucoup' }], [CHICKEN]), /Poulet/);
});

test('validation : produit permanent sans limite de stock', () => {
  assert.equal(resolveMustUse([{ itemId: 4, quantityText: '3' }], [SALT])[0]?.quantity, 3);
});

test('validation : 5 produits maximum, produits inconnus ignorés', () => {
  const items = Array.from({ length: 7 }, (_, index) => makeItem({ id: index + 1, name: `P${index + 1}`, quantity: 10 }));
  const selections = items.map((item) => ({ itemId: item.id, quantityText: '' }));
  assert.equal(resolveMustUse(selections, items).length, 5);
  assert.deepEqual(resolveMustUse([{ itemId: 99, quantityText: '1' }], items), []);
});

test('une recette respecte les produits imposés seulement si elle les utilise tous', () => {
  const ingredients: RecipeIngredient[] = [{ itemId: 1, name: 'Poulet', quantityUsed: 1000, unit: 'g' }];
  const mustUse = [{ itemId: 1, name: 'Poulet', quantity: 1000, unit: 'g' }];
  assert.equal(respectsMustUse(ingredients, mustUse), true);
  assert.equal(respectsMustUse(ingredients, [...mustUse, { itemId: 4, name: 'Sel', quantity: null, unit: 'unité' }]), false);
  assert.equal(respectsMustUse(ingredients, []), true);
});
