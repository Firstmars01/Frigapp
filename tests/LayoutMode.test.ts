/**
 * Fichier : LayoutMode.test.ts
 * Rôle : tests du choix de mise en page selon la taille de l'écran (téléphone / tablette).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getLayoutMode } from '@/utils/LayoutMode';

test('téléphone : ni tablette ni deux colonnes, même en paysage', () => {
  assert.deepEqual(getLayoutMode(411, 891), { isTablet: false, twoColumns: false });
  assert.deepEqual(getLayoutMode(891, 411), { isTablet: false, twoColumns: false });
});

test('petite tablette en portrait : tablette, une colonne', () => {
  assert.deepEqual(getLayoutMode(600, 960), { isTablet: true, twoColumns: false });
});

test('tablette en paysage ou grande tablette : deux colonnes', () => {
  assert.deepEqual(getLayoutMode(1280, 800), { isTablet: true, twoColumns: true });
  assert.deepEqual(getLayoutMode(840, 1200), { isTablet: true, twoColumns: true });
});
