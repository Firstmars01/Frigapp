/**
 * Fichier : RecipeDedup.test.ts
 * Rôle : tests du retrait des recettes déjà vues (historique, recettes enregistrées).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { removeKnownTitles } from '@/utils/RecipeDedup';

const recipe = (title: string) => ({ title });

test('retire les titres déjà connus, sans tenir compte des accents ni des majuscules', () => {
  const kept = removeKnownTitles([recipe('Gratin dauphinois'), recipe('Poulet basquaise')], ['GRATIN DAUPHINOIS ']);
  assert.deepEqual(kept.map((r) => r.title), ['Poulet basquaise']);
});

test('retire aussi les doublons dans une même génération', () => {
  const kept = removeKnownTitles([recipe('Crêpes'), recipe('crepes'), recipe('Gaufres')], []);
  assert.deepEqual(kept.map((r) => r.title), ['Crêpes', 'Gaufres']);
});
