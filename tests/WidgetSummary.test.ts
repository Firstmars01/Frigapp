/**
 * Fichier : WidgetSummary.test.ts
 * Rôle : tests du contenu du widget d'écran d'accueil (produits qui périment bientôt).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWidgetSummary } from '@/utils/WidgetSummary';
import { makeItem } from './Fixtures';

const TODAY = new Date(2026, 11, 8);

test('produits à surveiller (périmés ou J-3), plus urgents d abord, 3 affichés', () => {
  const items = [
    makeItem({ id: 1, name: 'Yaourt', expiryDate: '2026-12-10' }),
    makeItem({ id: 2, name: 'Lait', expiryDate: '2026-12-08' }),
    makeItem({ id: 3, name: 'Jambon', expiryDate: '2026-12-07' }),
    makeItem({ id: 4, name: 'Crème', expiryDate: '2026-12-09' }),
    makeItem({ id: 5, name: 'Beurre', expiryDate: '2026-12-25' }),
  ];
  assert.deepEqual(buildWidgetSummary(items, TODAY), {
    count: 4,
    lines: [
      { name: 'Jambon', label: 'Périmé' },
      { name: 'Lait', label: "Aujourd'hui" },
      { name: 'Crème', label: 'Demain' },
    ],
  });
});

test('ignorés : épuisés, permanents, sans date', () => {
  const items = [
    makeItem({ id: 1, name: 'Vide', quantity: 0, expiryDate: '2026-12-08' }),
    makeItem({ id: 2, name: 'Sel', isPermanent: true, expiryDate: '2026-12-08' }),
    makeItem({ id: 3, name: 'Riz', expiryDate: null }),
  ];
  assert.deepEqual(buildWidgetSummary(items, TODAY), { count: 0, lines: [] });
});

test('libellé J-2 et J-3', () => {
  const items = [makeItem({ id: 1, name: 'A', expiryDate: '2026-12-11' }), makeItem({ id: 2, name: 'B', expiryDate: '2026-12-10' })];
  assert.deepEqual(buildWidgetSummary(items, TODAY).lines.map((l) => l.label), ['J-2', 'J-3']);
});
