/**
 * Fichier : InventoryFilters.test.ts
 * Rôle : tests du filtre combiné zone + recherche de l'inventaire.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PantryItem } from '@/types/Pantry';
import { filterItems } from '@/utils/InventoryFilters';
import { makeItem } from './Fixtures';

/**
 * Crée un article de test.
 * @param id identifiant
 * @param name nom
 * @param category zone
 * @returns article
 */
function item(id: number, name: string, category: PantryItem['category']): PantryItem {
  return makeItem({ id, name, category });
}

const ITEMS = [item(1, 'Lait', 'Frigo'), item(2, 'Lait de coco', 'Placard'), item(3, 'Crème fraîche', 'Frigo')];

test('sans recherche, le filtre de zone s applique', () => {
  assert.deepEqual(filterItems(ITEMS, 'Frigo').map((i) => i.id), [1, 3]);
});

test('avec une recherche, toutes les zones sont parcourues', () => {
  assert.deepEqual(filterItems(ITEMS, 'Frigo', 'lait').map((i) => i.id), [1, 2]);
});

test('la recherche ignore accents et majuscules', () => {
  assert.deepEqual(filterItems(ITEMS, 'Tous', 'CREME').map((i) => i.id), [3]);
});
