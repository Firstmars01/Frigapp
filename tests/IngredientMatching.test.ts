/**
 * Fichier : IngredientMatching.test.ts
 * Rôle : tests du rattachement d'un ingrédient de recette à un produit de l'inventaire.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RecipeIngredient } from '@/types/Recipe';
import { findPantryMatch } from '@/utils/IngredientMatching';
import { makeItem } from './Fixtures';

/**
 * Crée un ingrédient de test.
 * @param name nom
 * @param itemId produit relié
 * @returns ingrédient
 */
function ingredient(name: string, itemId: number | null = null): RecipeIngredient {
  return { name, itemId, quantityUsed: 100, unit: 'g' };
}

test('le produit relié par numéro est prioritaire', () => {
  const items = [makeItem({ id: 1, name: 'Beurre' }), makeItem({ id: 2, name: 'Lait' })];
  assert.equal(findPantryMatch(ingredient('Lait', 1), items)?.id, 1);
});

test('numéro obsolète : rattachement par nom sans accents', () => {
  const items = [makeItem({ id: 7, name: 'Crème fraîche' })];
  assert.equal(findPantryMatch(ingredient('creme fraiche', 99), items)?.id, 7);
});

test('plusieurs produits du même nom : le plus proche de la péremption', () => {
  const items = [
    makeItem({ id: 1, name: 'Lait', expiryDate: '2026-12-05' }),
    makeItem({ id: 2, name: 'Lait', expiryDate: null }),
    makeItem({ id: 3, name: 'Lait', expiryDate: '2026-12-01' }),
  ];
  assert.equal(findPantryMatch(ingredient('Lait'), items)?.id, 3);
});

test('un produit en stock passe avant un produit épuisé', () => {
  const items = [
    makeItem({ id: 1, name: 'Lait', quantity: 0, expiryDate: '2026-11-30' }),
    makeItem({ id: 2, name: 'Lait', quantity: 1, expiryDate: '2026-12-10' }),
  ];
  assert.equal(findPantryMatch(ingredient('Lait'), items)?.id, 2);
});

test('aucun produit correspondant : null', () => {
  assert.equal(findPantryMatch(ingredient('Eau'), [makeItem({ id: 1, name: 'Lait' })]), null);
});

test('produit relié épuisé : un produit du même nom en stock passe devant', () => {
  const items = [makeItem({ id: 12, name: 'Œufs', quantity: 0 }), makeItem({ id: 40, name: 'Oeufs', quantity: 6 })];
  assert.equal(findPantryMatch(ingredient('Œufs', 12), items)?.id, 40);
});

test('produit relié épuisé sans autre choix : il reste relié', () => {
  const items = [makeItem({ id: 12, name: 'Œufs', quantity: 0 })];
  assert.equal(findPantryMatch(ingredient('Œufs', 12), items)?.id, 12);
});
