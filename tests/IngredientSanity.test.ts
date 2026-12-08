/**
 * Fichier : IngredientSanity.test.ts
 * Rôle : tests de la correction des quantités incohérentes renvoyées par l'IA
 * (ex : "500 kg" de poulet alors qu'il y a 1 kg : l'IA voulait dire 500 g).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RecipeIngredient } from '@/types/Recipe';
import { fixIngredientQuantity } from '@/utils/IngredientSanity';
import { makeItem } from './Fixtures';

/**
 * Crée un ingrédient de test.
 * @param quantityUsed quantité
 * @param unit unité
 * @returns ingrédient
 */
function ing(quantityUsed: number, unit: string): RecipeIngredient {
  return { itemId: 1, name: 'Poulet', quantityUsed, unit };
}

const CHICKEN = makeItem({ id: 1, name: 'Poulet', quantity: 1, unit: 'kg' });
const MILK = makeItem({ id: 2, name: 'Lait', quantity: 1, unit: 'L' });

test('500 kg sur 1 kg en stock : c étaient 500 g', () => {
  assert.deepEqual(fixIngredientQuantity(ing(500, 'kg'), CHICKEN), ing(500, 'g'));
});

test('250 L sur 1 L en stock : c étaient 250 ml', () => {
  assert.deepEqual(fixIngredientQuantity(ing(250, 'L'), MILK), ing(250, 'ml'));
});

test('quantités cohérentes : inchangées', () => {
  assert.deepEqual(fixIngredientQuantity(ing(0.5, 'kg'), CHICKEN), ing(0.5, 'kg'));
  assert.deepEqual(fixIngredientQuantity(ing(500, 'g'), CHICKEN), ing(500, 'g'));
  assert.deepEqual(fixIngredientQuantity(ing(2, 'c. à s.'), CHICKEN), ing(2, 'c. à s.'));
});

test('l IA dépasse vraiment le stock : ramené au stock disponible', () => {
  assert.deepEqual(fixIngredientQuantity(ing(3, 'kg'), CHICKEN), ing(1, 'kg'));
  assert.deepEqual(fixIngredientQuantity(ing(1500, 'g'), CHICKEN), ing(1, 'kg'));
});

test('produit permanent : seule l erreur d unité évidente est corrigée', () => {
  const salt = makeItem({ id: 4, name: 'Sel', quantity: 1, unit: 'kg', isPermanent: true });
  assert.deepEqual(fixIngredientQuantity(ing(10, 'kg'), salt), ing(10, 'g'));
  assert.deepEqual(fixIngredientQuantity(ing(0.2, 'kg'), salt), ing(0.2, 'kg'));
});

test('sans produit relié ou unité inconnue : inchangé', () => {
  assert.deepEqual(fixIngredientQuantity(ing(500, 'kg'), null), ing(500, 'kg'));
  assert.deepEqual(fixIngredientQuantity(ing(5, 'bidon'), CHICKEN), ing(5, 'bidon'));
});
