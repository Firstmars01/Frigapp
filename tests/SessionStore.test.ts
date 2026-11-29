/**
 * Fichier : SessionStore.test.ts
 * Rôle : tests de la mémoire de session (valeurs gardées tant que l'app est ouverte).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSessionValue, writeSessionValue } from '@/utils/SessionStore';

test('renvoie la valeur initiale tant que rien n est écrit', () => {
  assert.deepEqual(readSessionValue('test-vide', []), []);
});

test('garde la dernière valeur écrite', () => {
  writeSessionValue('test-recettes', ['Crêpes']);
  assert.deepEqual(readSessionValue('test-recettes', []), ['Crêpes']);
});
