/**
 * Fichier : Format.test.ts
 * Rôle : tests des formats d'affichage (durées).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, formatRecipeTimes } from '@/utils/Format';

test('durées lisibles', () => {
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(120), '2 h');
  assert.equal(formatDuration(1460), '24 h 20');
});

test('temps actif et total : le total n apparaît que s il est plus long', () => {
  assert.equal(formatRecipeTimes(20, 1460), '20 min actif, 24 h 20 au total');
  assert.equal(formatRecipeTimes(30, 30), '30 min');
  assert.equal(formatRecipeTimes(30, null), '30 min');
  assert.equal(formatRecipeTimes(null, null), '');
});
