/**
 * Fichier : UndoPlan.test.ts
 * Rôle : tests de l'annulation de la dernière cuisson (mémorisation, expiration, remise en stock).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLastCook, computeRestores, msUntilUndoExpires, parseLastCook } from '@/utils/UndoPlan';
import { makeItem } from './Fixtures';

const NOW = new Date('2026-11-30T12:00:00.000Z');
const FLOUR = makeItem({ id: 1, name: 'Farine', quantity: 500, unit: 'g' });
const EGGS = makeItem({ id: 2, name: 'Œufs', quantity: 6, unit: 'unité' });

test('mémorise uniquement ce qui a été retiré', () => {
  const last = buildLastCook('Crêpes', [{ item: FLOUR, remaining: 250 }, { item: EGGS, remaining: 6 }], NOW);
  assert.deepEqual(last, { title: 'Crêpes', cookedAt: NOW.toISOString(), restores: [{ itemId: 1, amount: 250 }] });
});

test('relit la dernière cuisson pendant 24 h, puis plus', () => {
  const json = JSON.stringify(buildLastCook('Crêpes', [{ item: FLOUR, remaining: 250 }], NOW));
  assert.equal(parseLastCook(json, new Date('2026-12-01T11:59:00.000Z'))?.title, 'Crêpes');
  assert.equal(parseLastCook(json, new Date('2026-12-01T12:01:00.000Z')), null);
});

test('réglage absent, vide ou corrompu : rien à annuler', () => {
  assert.equal(parseLastCook(null, NOW), null);
  assert.equal(parseLastCook('', NOW), null);
  assert.equal(parseLastCook('{pas du json', NOW), null);
  assert.equal(parseLastCook(JSON.stringify({ title: 'x', cookedAt: NOW.toISOString(), restores: [{ itemId: 'a', amount: 1 }] }), NOW), null);
});

test('rajoute les quantités au stock actuel (achats faits entre-temps conservés)', () => {
  const last = { title: 'Crêpes', cookedAt: NOW.toISOString(), restores: [{ itemId: 1, amount: 250 }] };
  const now = makeItem({ id: 1, name: 'Farine', quantity: 1250, unit: 'g' });
  assert.deepEqual(computeRestores(last, [now]).map((r) => [r.item.id, r.quantity]), [[1, 1500]]);
});

test('produit supprimé depuis : ignoré sans erreur', () => {
  const last = { title: 'Crêpes', cookedAt: NOW.toISOString(), restores: [{ itemId: 99, amount: 3 }] };
  assert.deepEqual(computeRestores(last, [FLOUR]), []);
});

test('jamais au-delà du maximum autorisé', () => {
  const last = { title: 'x', cookedAt: NOW.toISOString(), restores: [{ itemId: 1, amount: 99_999 }] };
  const full = makeItem({ id: 1, name: 'Farine', quantity: 50_000, unit: 'g' });
  assert.equal(computeRestores(last, [full])[0]?.quantity, 100_000);
});

test('délai avant expiration de l annulation', () => {
  const last = { title: 'x', cookedAt: NOW.toISOString(), restores: [{ itemId: 1, amount: 1 }] };
  assert.equal(msUntilUndoExpires(last, new Date('2026-11-30T23:00:00.000Z')), 13 * 60 * 60 * 1000);
  assert.equal(msUntilUndoExpires(last, new Date('2026-12-02T00:00:00.000Z')), 0);
});

test('mémorise l entrée d historique pour pouvoir l annuler', () => {
  const history = { id: 5, created: true, previousDate: null };
  const last = buildLastCook('Crêpes', [{ item: FLOUR, remaining: 250 }], NOW, history);
  assert.deepEqual(parseLastCook(JSON.stringify(last), NOW)?.history, history);
});

test('ancienne dernière cuisson sans historique : toujours lisible', () => {
  const json = JSON.stringify({ title: 'x', cookedAt: NOW.toISOString(), restores: [{ itemId: 1, amount: 1 }] });
  assert.equal(parseLastCook(json, NOW)?.history, undefined);
});
