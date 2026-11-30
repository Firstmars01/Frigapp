/**
 * Fichier : MustUse.test.ts
 * Rôle : tests des produits utilisables en recette et du nettoyage des produits imposés.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isUsableForRecipes, pruneMustUse } from '@/utils/RecipeAvailability';
import { makeItem } from './Fixtures';

const TODAY = new Date(2026, 10, 30);

test('utilisable : en stock et non périmé, ou permanent', () => {
  assert.equal(isUsableForRecipes(makeItem({ id: 1, name: 'Lait', quantity: 1, expiryDate: '2026-12-02' }), TODAY), true);
  assert.equal(isUsableForRecipes(makeItem({ id: 2, name: 'Lait', quantity: 1, expiryDate: '2026-11-29' }), TODAY), false);
  assert.equal(isUsableForRecipes(makeItem({ id: 3, name: 'Beurre', quantity: 0 }), TODAY), false);
  assert.equal(isUsableForRecipes(makeItem({ id: 4, name: 'Sel', quantity: 0, isPermanent: true }), TODAY), true);
});

test('produits imposés : ceux supprimés, épuisés ou périmés sont retirés et comptés', () => {
  const items = [
    makeItem({ id: 1, name: 'Poulet', quantity: 1 }),
    makeItem({ id: 3, name: 'Beurre', quantity: 0 }),
  ];
  assert.deepEqual(pruneMustUse([1, 3, 99], items, TODAY), { kept: [1], removed: 2 });
  assert.deepEqual(pruneMustUse([1], items, TODAY), { kept: [1], removed: 0 });
});
