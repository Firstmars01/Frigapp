/**
 * Fichier : RecipeValidation.ts
 * Rôle : validation et nettoyage du formulaire de recette (création / modification)
 * avant écriture en base.
 */
import { LIMITS } from '@/constants/Config';
import type { IngredientDraft, RecipeDraft, RecipeIngredient, SavedRecipeInput } from '@/types/Recipe';
import { ValidationError } from '@/utils/Errors';
import { parseQuantity, sanitizeText } from '@/utils/Sanitize';
import { normalizeRecipeUnit } from '@/utils/UnitConversion';

/**
 * Lit une durée en minutes entières.
 * @param raw texte saisi
 * @param max durée maximale acceptée
 * @returns minutes, ou null si vide ou invalide
 */
function parseMinutes(raw: string, max: number): number | null {
  const value = Number(raw.trim());
  if (!raw.trim() || !Number.isInteger(value) || value < 1 || value > max) return null;
  return value;
}

/**
 * Lit le nombre de personnes (vide = valeur par défaut).
 * @param raw texte saisi
 * @returns nombre de personnes
 * @throws ValidationError hors de 1 à 12 ou non entier
 */
function parseServings(raw: string): number {
  if (!raw.trim()) return LIMITS.servingsDefault;
  const value = Number(raw.trim());
  if (!Number.isInteger(value) || value < LIMITS.servingsMin || value > LIMITS.servingsMax) {
    throw new ValidationError(`Nombre de personnes : de ${LIMITS.servingsMin} à ${LIMITS.servingsMax}.`);
  }
  return value;
}

/**
 * Valide un ingrédient saisi.
 * @param draft ingrédient du formulaire
 * @returns ingrédient nettoyé, ou null si sans nom (ligne vide ignorée)
 * @throws ValidationError si la quantité est illisible
 */
function validateIngredient(draft: IngredientDraft): RecipeIngredient | null {
  const name = sanitizeText(draft.name, LIMITS.nameMax);
  if (!name) return null;
  // Quantité vide autorisée : ingrédient "à volonté", affiché sans dose
  const quantity = draft.quantityText.trim() === '' ? 0 : parseQuantity(draft.quantityText);
  if (quantity === null) throw new ValidationError(`Quantité invalide pour « ${name} ».`);
  // Unité vide = "unité" ; unité inconnue refusée pour ne pas fausser les déductions
  const unit = draft.unit.trim() === '' ? 'unité' : normalizeRecipeUnit(draft.unit);
  if (unit === null) throw new ValidationError(`Unité inconnue pour « ${name} », choisis-en une.`);
  const itemId = Number.isInteger(draft.itemId) && (draft.itemId ?? 0) > 0 ? draft.itemId : null;
  return { name, quantityUsed: quantity, unit, itemId };
}

/**
 * Valide le formulaire de recette.
 * @param draft valeurs du formulaire
 * @returns recette prête pour la base
 * @throws ValidationError avec un message clair
 */
export function validateRecipeDraft(draft: RecipeDraft): SavedRecipeInput {
  const title = sanitizeText(draft.title, LIMITS.recipeTitleMax);
  if (!title) throw new ValidationError('Le titre de la recette est obligatoire.');
  if (draft.ingredients.length > LIMITS.recipeMaxIngredients) {
    throw new ValidationError(`${LIMITS.recipeMaxIngredients} ingrédients maximum.`);
  }
  if (draft.steps.length > LIMITS.recipeMaxSteps) throw new ValidationError(`${LIMITS.recipeMaxSteps} étapes maximum.`);

  const ingredients = draft.ingredients.map(validateIngredient).filter((item): item is RecipeIngredient => item !== null);
  const steps = draft.steps.map((step) => sanitizeText(step, LIMITS.stepMax)).filter((step) => step !== '');
  if (ingredients.length === 0 && steps.length === 0) {
    throw new ValidationError('Ajoute au moins un ingrédient ou une étape.');
  }
  return {
    title,
    servings: parseServings(draft.servingsText),
    prepTimeMinutes: parseMinutes(draft.prepTimeText, LIMITS.prepTimeMaxMinutes),
    marinadeMinutes: parseMinutes(draft.marinadeText, LIMITS.marinadeMaxMinutes),
    cookingMinutes: parseMinutes(draft.cookingText, LIMITS.cookingMaxMinutes),
    totalTimeMinutes: parseMinutes(draft.totalTimeText, LIMITS.totalTimeMaxMinutes),
    ingredients,
    steps,
  };
}
