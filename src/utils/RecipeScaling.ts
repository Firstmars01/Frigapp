/**
 * Fichier : RecipeScaling.ts
 * Rôle : adaptation des quantités d'une recette à un autre nombre de personnes, avec des
 * arrondis lisibles (gramme près, demi-œuf, demi-cuillère).
 */
import { LIMITS } from '@/constants/Config';
import type { RecipeIngredient } from '@/types/Recipe';
import { normalizeRecipeUnit } from '@/utils/UnitConversion';

// Unités qui se comptent : arrondies au demi
const HALF_UNITS: ReadonlySet<string> = new Set(['unité', 'pincée', 'c. à c.', 'c. à s.']);
// Unités fines : arrondies à l'entier
const WHOLE_UNITS: ReadonlySet<string> = new Set(['g', 'ml']);

/**
 * Ramène un nombre de personnes entre 1 et 12 (valeur par défaut si illisible).
 * @param value valeur quelconque
 * @returns nombre de personnes valide
 */
export function clampServings(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return LIMITS.servingsDefault;
  return Math.min(LIMITS.servingsMax, Math.max(LIMITS.servingsMin, Math.round(value)));
}

/**
 * Arrondit une quantité recalculée selon son unité.
 * @param value quantité brute
 * @param unit unité (texte libre)
 * @returns quantité arrondie, jamais nulle si la valeur ne l'est pas
 */
function roundForUnit(value: number, unit: string): number {
  const normalized = normalizeRecipeUnit(unit) ?? unit;
  if (HALF_UNITS.has(normalized)) return Math.max(0.5, Math.round(value * 2) / 2);
  if (WHOLE_UNITS.has(normalized)) return Math.max(1, Math.round(value));
  return Math.max(0.01, Math.round(value * 100) / 100);
}

/**
 * Recalcule les quantités pour un autre nombre de personnes (sans modifier l'original).
 * @param ingredients ingrédients de la recette
 * @param from nombre de personnes prévu par la recette
 * @param to nombre de personnes voulu
 * @returns nouveaux ingrédients
 */
export function scaleIngredients(ingredients: RecipeIngredient[], from: number, to: number): RecipeIngredient[] {
  if (from === to) return ingredients.map((ingredient) => ({ ...ingredient }));
  const factor = to / from;
  return ingredients.map((ingredient) => ({
    ...ingredient,
    quantityUsed: ingredient.quantityUsed > 0 ? roundForUnit(ingredient.quantityUsed * factor, ingredient.unit) : 0,
  }));
}
