/**
 * Fichier : TextSearch.test.ts
 * Rôle : tests de la recherche insensible aux accents et aux majuscules.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesSearch, normalizeForSearch } from '@/utils/TextSearch';

test('normalise accents, majuscules et espaces', () => {
  assert.equal(normalizeForSearch('  Crème   Fraîche '), 'creme fraiche');
});

test('remplace les ligatures œ et æ', () => {
  assert.equal(normalizeForSearch('Œuf'), 'oeuf');
  assert.equal(normalizeForSearch('Cæsar'), 'caesar');
});

test('trouve un produit sans tenir compte des accents', () => {
  assert.equal(matchesSearch('Crème fraîche', 'CREME'), true);
  assert.equal(matchesSearch('Œufs bio', 'oeuf'), true);
});

test('ne trouve pas un produit différent', () => {
  assert.equal(matchesSearch('Lait', 'beurre'), false);
});

test('une recherche vide ou faite d espaces trouve tout', () => {
  assert.equal(matchesSearch('Lait', ''), true);
  assert.equal(matchesSearch('Lait', '   '), true);
});
