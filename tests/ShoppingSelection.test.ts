/**
 * Fichier : ShoppingSelection.test.ts
 * Rôle : tests de l'ajout aux courses de produits existants (liste proposée, tri, quantités).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ShoppingItem } from '@/types/Shopping';
import { buildShoppingInputs, defaultSelection, listPantryForShopping } from '@/utils/ShoppingSelection';
import { makeItem } from './Fixtures';

/**
 * Crée une ligne de courses de test.
 * @param overrides champs à imposer
 * @returns ligne
 */
function line(overrides: Partial<ShoppingItem>): ShoppingItem {
  return { id: 1, name: 'x', quantity: 1, unit: 'unité', category: 'Frigo', isChecked: false, pantryItemId: null, createdAt: '', ...overrides };
}

const ITEMS = [
  makeItem({ id: 1, name: 'Yaourt', quantity: 4 }),
  makeItem({ id: 2, name: 'Beurre', quantity: 0 }),
  makeItem({ id: 3, name: 'Éclairs', quantity: 2 }),
  makeItem({ id: 4, name: 'Sel', quantity: 1, isPermanent: true }),
  makeItem({ id: 5, name: 'Lait', quantity: 0 }),
];

test('épuisés en premier, puis ordre alphabétique sans tenir compte des accents', () => {
  assert.deepEqual(listPantryForShopping(ITEMS, []).map((i) => i.name), ['Beurre', 'Lait', 'Éclairs', 'Sel', 'Yaourt']);
});

test('cache les produits déjà à acheter (lien ou même nom), garde les lignes déjà cochées', () => {
  const pending = [
    line({ pantryItemId: 2, name: 'Beurre doux' }),
    line({ id: 2, name: 'eclairs' }),
    line({ id: 3, name: 'Lait', isChecked: true }),
  ];
  assert.deepEqual(listPantryForShopping(ITEMS, pending).map((i) => i.id), [5, 4, 1]);
});

test('quantité proposée selon l unité', () => {
  assert.deepEqual(defaultSelection(makeItem({ id: 9, name: 'Farine', unit: 'kg' })).quantityText, '1');
  assert.deepEqual(defaultSelection(makeItem({ id: 9, name: 'Farine', unit: 'g' })).quantityText, '500');
});

test('construit les lignes de courses reliées aux produits', () => {
  const butter = makeItem({ id: 2, name: 'Beurre', unit: 'g', category: 'Frigo' });
  assert.deepEqual(buildShoppingInputs([{ item: butter, quantityText: '0,25', unit: 'kg' }]), [
    { name: 'Beurre', quantity: 0.25, unit: 'kg', category: 'Frigo', pantryItemId: 2 },
  ]);
});

test('quantité vide = quantité par défaut de l unité', () => {
  const milk = makeItem({ id: 5, name: 'Lait', unit: 'L' });
  assert.equal(buildShoppingInputs([{ item: milk, quantityText: '', unit: 'L' }])[0]?.quantity, 1);
});

test('quantité invalide ou nulle, unité inconnue : refusé avec le nom du produit', () => {
  const milk = makeItem({ id: 5, name: 'Lait', unit: 'L' });
  assert.throws(() => buildShoppingInputs([{ item: milk, quantityText: 'abc', unit: 'L' }]), /Lait/);
  assert.throws(() => buildShoppingInputs([{ item: milk, quantityText: '0', unit: 'L' }]), /Lait/);
  assert.throws(() => buildShoppingInputs([{ item: milk, quantityText: '1', unit: 'bidon' }]), /Lait/);
});
