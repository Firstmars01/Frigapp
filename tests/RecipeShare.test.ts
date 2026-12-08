/**
 * Fichier : RecipeShare.test.ts
 * Rôle : tests du texte d'une recette partagée par message.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatRecipeForSharing } from '@/utils/RecipeShare';

const RECIPE = {
  title: 'Bœuf mariné',
  servings: 4,
  prepTimeMinutes: 30,
  marinadeMinutes: 720,
  cookingMinutes: 240,
  totalTimeMinutes: 990,
  ingredients: [
    { itemId: 1, name: 'Bœuf', quantityUsed: 800, unit: 'g' },
    { itemId: null, name: 'Sel', quantityUsed: 0, unit: 'pincée' },
    { itemId: 2, name: 'Paprika fumé', quantityUsed: 1.5, unit: 'c. à s.' },
  ],
  steps: ['Couper la viande.', 'Mariner une nuit.'],
};

test('texte complet : titre, personnes, temps, ingrédients, étapes numérotées', () => {
  assert.equal(
    formatRecipeForSharing(RECIPE),
    [
      'Bœuf mariné',
      'Pour 4 personnes - Actif 30 min, marinade 12 h, cuisson 4 h, total 16 h 30',
      '',
      'Ingrédients :',
      '- Bœuf : 800 g',
      '- Sel',
      '- Paprika fumé : 1,5 c. à s.',
      '',
      'Étapes :',
      '1. Couper la viande.',
      '2. Mariner une nuit.',
      '',
      'Recette Frigapp',
    ].join('\n'),
  );
});

test('recette sans temps ni étapes : pas de lignes vides en trop', () => {
  const text = formatRecipeForSharing({ ...RECIPE, prepTimeMinutes: null, marinadeMinutes: null, cookingMinutes: null, totalTimeMinutes: null, steps: [] });
  assert.match(text, /^Bœuf mariné\nPour 4 personnes\n\nIngrédients :/);
  assert.doesNotMatch(text, /Étapes/);
});
