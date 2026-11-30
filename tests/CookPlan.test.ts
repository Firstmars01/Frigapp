/**
 * Fichier : CookPlan.test.ts
 * Rôle : tests du calcul des quantités à déduire après avoir cuisiné.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCookLines, computeDeductions, type CookLine } from '@/utils/CookPlan';
import { makeItem } from './Fixtures';

/**
 * Crée une ligne de cuisson de test.
 * @param itemId produit relié
 * @param quantityText quantité saisie
 * @param unit unité
 * @returns ligne
 */
function line(itemId: number | null, quantityText: string, unit: string): CookLine {
  return { key: `${itemId}-${quantityText}-${unit}`, name: `ingrédient ${itemId}`, quantityText, unit, itemId };
}

const FLOUR = makeItem({ id: 1, name: 'Farine', quantity: 500, unit: 'g' });
const EGGS = makeItem({ id: 2, name: 'Œufs', quantity: 1, unit: 'unité' });
const SALT = makeItem({ id: 3, name: 'Sel', quantity: 1, unit: 'unité', isPermanent: true });

test('déduit des grammes', () => {
  const result = computeDeductions([line(1, '200', 'g')], [FLOUR]);
  assert.deepEqual(result.updates.map((u) => [u.item.id, u.remaining]), [[1, 300]]);
});

test('convertit les kilos en grammes', () => {
  const result = computeDeductions([line(1, '0,3', 'kg')], [FLOUR]);
  assert.equal(result.updates[0]?.remaining, 200);
});

test('ne descend jamais sous zéro', () => {
  const result = computeDeductions([line(2, '2', 'unité')], [EGGS]);
  assert.equal(result.updates[0]?.remaining, 0);
});

test('unités incompatibles : signalé, rien déduit', () => {
  const result = computeDeductions([line(2, '100', 'g')], [EGGS]);
  assert.deepEqual(result.updates, []);
  // Le bilan reprend le nom de l'ingrédient de la recette
  assert.deepEqual(result.incompatible, ['ingrédient 2']);
});

test('ingrédient non relié : signalé, pas d erreur', () => {
  const result = computeDeductions([line(null, '1', 'unité')], [EGGS]);
  assert.deepEqual(result.unlinked, ['ingrédient null']);
});

test('deux lignes sur le même produit s additionnent', () => {
  const result = computeDeductions([line(1, '100', 'g'), line(1, '100', 'g')], [FLOUR]);
  assert.deepEqual(result.updates.map((u) => u.remaining), [300]);
});

test('quantité vide ou nulle : ligne ignorée', () => {
  const result = computeDeductions([line(1, '', 'g'), line(1, '0', 'g'), line(null, '', 'g')], [FLOUR]);
  assert.deepEqual(result, { updates: [], unlinked: [], incompatible: [], invalid: [], emptied: [] });
});

test('les articles permanents ne sont jamais déduits', () => {
  const result = computeDeductions([line(3, '1', 'pincée')], [SALT]);
  assert.deepEqual(result, { updates: [], unlinked: [], incompatible: [], invalid: [], emptied: [] });
});

test('buildCookLines relie chaque ingrédient et garde ses doses', () => {
  const lines = buildCookLines(
    [
      { itemId: 99, name: 'farine', quantityUsed: 0.25, unit: 'kg' },
      { itemId: null, name: 'Eau', quantityUsed: 20, unit: 'cl' },
    ],
    [FLOUR],
  );
  assert.deepEqual(lines.map((l) => [l.name, l.quantityText, l.unit, l.itemId]), [
    ['farine', '0,25', 'kg', 1],
    ['Eau', '20', 'cl', null],
  ]);
  assert.notEqual(lines[0]?.key, lines[1]?.key);
});

test('quantité illisible : signalée, pas ignorée en silence', () => {
  const result = computeDeductions([line(1, '2..5', 'g')], [FLOUR]);
  assert.deepEqual(result.updates, []);
  assert.deepEqual(result.invalid, ['ingrédient 1']);
});

test('petit reste (moins de 25 % de la dose) : tout est retiré et signalé', () => {
  const eggplant = makeItem({ id: 7, name: 'Aubergine', quantity: 100, unit: 'g' });
  const result = computeDeductions([line(7, '80', 'g')], [eggplant]);
  assert.equal(result.updates[0]?.remaining, 0);
  assert.deepEqual(result.emptied, ['Aubergine']);
});

test('reste suffisant : déduction normale', () => {
  const eggplant = makeItem({ id: 7, name: 'Aubergine', quantity: 500, unit: 'g' });
  const result = computeDeductions([line(7, '80', 'g')], [eggplant]);
  assert.equal(result.updates[0]?.remaining, 420);
  assert.deepEqual(result.emptied, []);
});

test('produits à l unité : jamais arrondis', () => {
  const eggs = makeItem({ id: 8, name: 'Œufs', quantity: 3, unit: 'unité' });
  assert.equal(computeDeductions([line(8, '2', 'unité')], [eggs]).updates[0]?.remaining, 1);
});

test('épice en grammes déduite à partir de cuillères', () => {
  const curry = makeItem({ id: 9, name: 'Curry rouge', quantity: 50, unit: 'g', category: 'Épices & Condiments' });
  assert.equal(computeDeductions([line(9, '2', 'c. à s.')], [curry]).updates[0]?.remaining, 38);
});
