/**
 * Fichier : PantryValidation.test.ts
 * Rôle : tests de la validation des quantités saisies dans le formulaire produit.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validatePantryDraft } from '@/services/PantryValidation';
import { emptyDraft } from '@/utils/PantryDraft';

test('le brouillon vide a un champ quantité vide', () => {
  assert.equal(emptyDraft().quantityText, '');
});

test('une quantité laissée vide vaut 1', () => {
  assert.equal(validatePantryDraft(emptyDraft({ name: 'Lait' })).quantity, 1);
  assert.equal(validatePantryDraft(emptyDraft({ name: 'Lait', quantityText: '   ' })).quantity, 1);
});

test('la virgule décimale est acceptée', () => {
  assert.equal(validatePantryDraft(emptyDraft({ name: 'Lait', quantityText: '0,5' })).quantity, 0.5);
});

test('une quantité non numérique est refusée', () => {
  assert.throws(() => validatePantryDraft(emptyDraft({ name: 'Lait', quantityText: 'abc' })));
});
