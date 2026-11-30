/**
 * Fichier : DateUtils.test.ts
 * Rôle : tests du format de date courte (historique des recettes).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatShortDate } from '@/utils/DateUtils';

test('horodatage complet affiché en JJ/MM/AAAA (heure locale)', () => {
  const local = new Date(2026, 10, 30, 14, 5);
  assert.equal(formatShortDate(local.toISOString()), '30/11/2026');
});

test('horodatage illisible : chaîne vide', () => {
  assert.equal(formatShortDate('pas une date'), '');
});
