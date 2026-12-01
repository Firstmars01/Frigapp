/**
 * Fichier : RecipeValidation.test.ts
 * Rôle : tests de la validation du formulaire de recette manuelle.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { RecipeDraft } from '@/types/Recipe';
import { validateRecipeDraft } from '@/services/RecipeValidation';

/**
 * Crée un brouillon de recette valide, modifiable.
 * @param overrides champs à imposer
 * @returns brouillon
 */
function draft(overrides: Partial<RecipeDraft> = {}): RecipeDraft {
  return {
    title: 'Crêpes',
    prepTimeText: '20',
    totalTimeText: '',
    marinadeText: '',
    cookingText: '',
    servingsText: '4',
    ingredients: [{ name: 'Farine', quantityText: '250', unit: 'g', itemId: 4 }],
    steps: ['Mélanger.'],
    ...overrides,
  };
}

test('une recette valide est acceptée telle quelle', () => {
  assert.deepEqual(validateRecipeDraft(draft()), {
    title: 'Crêpes',
    prepTimeMinutes: 20,
    totalTimeMinutes: null,
    marinadeMinutes: null,
    cookingMinutes: null,
    servings: 4,
    ingredients: [{ name: 'Farine', quantityUsed: 250, unit: 'g', itemId: 4 }],
    steps: ['Mélanger.'],
  });
});

test('le titre est obligatoire', () => {
  assert.throws(() => validateRecipeDraft(draft({ title: '   ' })), /titre/i);
});

test('il faut au moins une étape ou un ingrédient', () => {
  assert.throws(() => validateRecipeDraft(draft({ ingredients: [], steps: ['  '] })));
  assert.doesNotThrow(() => validateRecipeDraft(draft({ ingredients: [] })));
  assert.doesNotThrow(() => validateRecipeDraft(draft({ steps: [] })));
});

test('les étapes et ingrédients vides sont retirés', () => {
  const result = validateRecipeDraft(
    draft({ steps: ['', 'Cuire.', '  '], ingredients: [{ name: ' ', quantityText: '1', unit: 'g', itemId: null }, ...draft().ingredients] }),
  );
  assert.deepEqual(result.steps, ['Cuire.']);
  assert.equal(result.ingredients.length, 1);
});

test('quantité vide = 0 (affiché sans dose), virgule acceptée, texte refusé', () => {
  const ing = (quantityText: string) => draft({ ingredients: [{ name: 'Sel', quantityText, unit: 'g', itemId: null }] });
  assert.equal(validateRecipeDraft(ing('')).ingredients[0]?.quantityUsed, 0);
  assert.equal(validateRecipeDraft(ing('1,5')).ingredients[0]?.quantityUsed, 1.5);
  assert.throws(() => validateRecipeDraft(ing('beaucoup')), /Sel/);
});

test('les unités sont normalisées, une unité inconnue est refusée', () => {
  const ing = (unit: string) => draft({ ingredients: [{ name: 'Lait', quantityText: '1', unit, itemId: null }] });
  assert.equal(validateRecipeDraft(ing('Grammes')).ingredients[0]?.unit, 'g');
  assert.throws(() => validateRecipeDraft(ing('bidon')), /Unité inconnue pour « Lait »/);
  // Les cuillères sont des unités de recette valides
  assert.equal(validateRecipeDraft(ing('cuillère à soupe')).ingredients[0]?.unit, 'c. à s.');
  assert.equal(validateRecipeDraft(ing('')).ingredients[0]?.unit, 'unité');
});

test('textes nettoyés et tronqués', () => {
  const result = validateRecipeDraft(draft({ title: 'a'.repeat(300) }));
  assert.equal(result.title.length, 120);
  // Un titre de recette IA (jusqu'à 120 caractères) n'est pas coupé à la modification
  assert.equal(validateRecipeDraft(draft({ title: 'b'.repeat(110) })).title.length, 110);
});

test('temps de préparation invalide = null', () => {
  assert.equal(validateRecipeDraft(draft({ prepTimeText: 'abc' })).prepTimeMinutes, null);
  assert.equal(validateRecipeDraft(draft({ prepTimeText: '' })).prepTimeMinutes, null);
  assert.equal(validateRecipeDraft(draft({ prepTimeText: '99999' })).prepTimeMinutes, null);
});

test('un numéro de produit invalide est ignoré', () => {
  const result = validateRecipeDraft(draft({ ingredients: [{ name: 'Lait', quantityText: '1', unit: 'L', itemId: -3 }] }));
  assert.equal(result.ingredients[0]?.itemId, null);
});

test('trop d étapes : refusé', () => {
  assert.throws(() => validateRecipeDraft(draft({ steps: Array.from({ length: 41 }, () => 'x') })));
});

test('modifier une recette sans rien changer la conserve à l identique', async () => {
  const { draftFromRecipe } = await import('@/utils/RecipeDraft');
  const saved = {
    id: 1,
    title: 'Pâtes',
    prepTimeMinutes: 15,
    totalTimeMinutes: 1460,
    marinadeMinutes: 720,
    cookingMinutes: 240,
    servings: 3,
    ingredients: [{ name: 'Pâtes', quantityUsed: 0.25, unit: 'kg', itemId: 3 }, { name: 'Sel', quantityUsed: 0, unit: 'pincée', itemId: null }],
    steps: ['Cuire.'],
    createdAt: '',
  };
  const { id: _id, createdAt: _createdAt, ...expected } = saved;
  assert.deepEqual(validateRecipeDraft(draftFromRecipe(saved)), expected);
});

test('nombre de personnes : vide = 2, de 1 à 12, sinon refusé', () => {
  assert.equal(validateRecipeDraft(draft({ servingsText: '' })).servings, 2);
  assert.equal(validateRecipeDraft(draft({ servingsText: '12' })).servings, 12);
  assert.throws(() => validateRecipeDraft(draft({ servingsText: '0' })), /personnes/);
  assert.throws(() => validateRecipeDraft(draft({ servingsText: '2,5' })), /personnes/);
});

test('temps total (marinade comprise) : jusqu à 72 h, sinon ignoré', () => {
  assert.equal(validateRecipeDraft(draft({ totalTimeText: '1440' })).totalTimeMinutes, 1440);
  assert.equal(validateRecipeDraft(draft({ totalTimeText: '5000' })).totalTimeMinutes, null);
});

test('marinade (48 h max) et cuisson (24 h max) : lues séparément', () => {
  const result = validateRecipeDraft(draft({ marinadeText: '720', cookingText: '240' }));
  assert.equal(result.marinadeMinutes, 720);
  assert.equal(result.cookingMinutes, 240);
  assert.equal(validateRecipeDraft(draft({ marinadeText: '3000' })).marinadeMinutes, null);
});
