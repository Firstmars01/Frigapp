/**
 * Fichier : IngredientSanity.ts
 * Rôle : corrige les quantités incohérentes renvoyées par l'IA pour un produit de l'inventaire :
 * erreur d'unité évidente ("500 kg" au lieu de 500 g) et dépassement du stock disponible.
 */
import type { PantryItem } from '@/types/Pantry';
import type { RecipeIngredient } from '@/types/Recipe';
import { convertQuantity, normalizeRecipeUnit, type RecipeUnit } from '@/utils/UnitConversion';

// Unité fine correspondant à une grosse unité : l'IA écrit souvent des grammes avec "kg"
const SMALLER_UNIT: Partial<Record<RecipeUnit, RecipeUnit>> = { kg: 'g', L: 'ml' };
// En dessous, une quantité en kg ou L est plausible (0,5 kg, 2 L...) : pas de correction d'unité
const UNIT_SLIP_MIN = 10;
// Marge pour les arrondis de conversion
const EPSILON = 1e-9;

/**
 * Corrige un ingrédient d'une recette générée par rapport au produit relié.
 * @param ingredient ingrédient renvoyé par l'IA
 * @param item produit de l'inventaire relié, ou null
 * @returns ingrédient corrigé (inchangé s'il est cohérent)
 */
export function fixIngredientQuantity(ingredient: RecipeIngredient, item: PantryItem | null): RecipeIngredient {
  if (!item) return ingredient;
  const unit = normalizeRecipeUnit(ingredient.unit);
  if (!unit) return ingredient;
  const used = convertQuantity(ingredient.quantityUsed, unit, item.unit);
  if (used === null) return ingredient;

  const limit = item.isPermanent ? null : item.quantity;
  const exceeds = limit !== null && used > limit + EPSILON;
  const smaller = SMALLER_UNIT[unit];

  // Erreur d'unité évidente : "500 kg" pour 1 kg en stock, ou "10 kg" de sel
  if (smaller && ingredient.quantityUsed >= UNIT_SLIP_MIN && (exceeds || item.isPermanent)) {
    const asSmaller = convertQuantity(ingredient.quantityUsed, smaller, item.unit);
    if (asSmaller !== null && (limit === null || asSmaller <= limit + EPSILON)) return { ...ingredient, unit: smaller };
  }
  // Dépassement réel : la recette ne peut pas utiliser plus que le stock
  if (exceeds && limit !== null) return { ...ingredient, quantityUsed: limit, unit: item.unit };
  return ingredient;
}
