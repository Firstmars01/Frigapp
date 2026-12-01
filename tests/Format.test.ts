/**
 * Fichier : Format.test.ts
 * Rôle : tests des formats d'affichage (durées).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, formatRecipeTimeline } from '@/utils/Format';

test('durées lisibles', () => {
  assert.equal(formatDuration(45), '45 min');
  assert.equal(formatDuration(120), '2 h');
  assert.equal(formatDuration(1460), '24 h 20');
});

test('détail des temps : actif, marinade, cuisson, total ; parties vides omises', () => {
  assert.equal(formatRecipeTimeline({ prep: 30, marinade: 720, cooking: 240, total: 990 }), 'Actif 30 min, marinade 12 h, cuisson 4 h, total 16 h 30');
  assert.equal(formatRecipeTimeline({ prep: 20, marinade: null, cooking: 0, total: 20 }), 'Actif 20 min');
  assert.equal(formatRecipeTimeline({ prep: null, marinade: null, cooking: null, total: null }), '');
});
