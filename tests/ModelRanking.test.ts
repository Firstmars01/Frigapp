/**
 * Fichier : ModelRanking.test.ts
 * Rôle : tests du classement des modèles Gemini : le meilleur modèle gratuit d'abord
 * ("flash" le plus récent, version stable), puis les "flash-lite", les "pro" (payants) en dernier.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankModels } from '@/services/gemini/GeminiClient';

test('flash récent d abord, puis flash-lite, pro en dernier', () => {
  const ranked = rankModels(['gemini-3.5-flash-lite', 'gemini-3.1-pro-preview', 'gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.1-flash-lite']);
  assert.deepEqual(ranked, ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.1-pro-preview']);
});

test('à version égale, la version stable passe avant la préversion', () => {
  assert.deepEqual(rankModels(['gemini-3.8-flash-preview-09', 'gemini-3.8-flash']), ['gemini-3.8-flash', 'gemini-3.8-flash-preview-09']);
});
