/**
 * Fichier : TitleMatching.test.ts
 * Rôle : tests de la détection des titres de recette en double.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSameTitleId, hasSameTitle } from '@/utils/TitleMatching';

const EXISTING = [
  { id: 1, title: 'Éclair au chocolat' },
  { id: 2, title: 'Œufs mimosa' },
];

test('ignore accents, ligatures, majuscules et espaces', () => {
  assert.equal(hasSameTitle(EXISTING, 'eclair AU   chocolat '), true);
  assert.equal(hasSameTitle(EXISTING, 'oeufs Mimosa'), true);
});

test('un titre différent n est pas un doublon', () => {
  assert.equal(hasSameTitle(EXISTING, 'Éclair au café'), false);
});

test('la recette en cours de modification est ignorée', () => {
  assert.equal(hasSameTitle(EXISTING, 'éclair au chocolat', 1), false);
  assert.equal(hasSameTitle(EXISTING, 'éclair au chocolat', 2), true);
});

test('retrouve l identifiant d une recette au même titre', () => {
  assert.equal(findSameTitleId(EXISTING, 'oeufs MIMOSA'), 2);
  assert.equal(findSameTitleId(EXISTING, 'Tarte'), null);
});
