/**
 * Fichier : RecipeService.ts
 * Rôle : génération de recettes depuis le stock, déstockage après cuisson, sauvegarde en favori.
 */
import { LIMITS } from '@/constants/Config';
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeRepository from '@/database/RecipeRepository';
import type { PantryItem } from '@/types/Pantry';
import type { GeneratedRecipe, RecipeRequest } from '@/types/Recipe';
import { daysUntil } from '@/utils/DateUtils';
import { UserFacingError } from '@/utils/Errors';
import { roundQuantity, sanitizeText } from '@/utils/Sanitize';
import { convertQuantity } from '@/utils/UnitConversion';
import * as GeminiService from '@/services/gemini/GeminiService';
import { refreshSilently } from '@/services/NotificationService';

/** Bilan du déstockage après cuisson. */
export interface CookResult {
  updatedCount: number;
  depleted: PantryItem[];
  skipped: string[];
}

/**
 * Indique si un article peut être proposé à l'IA (les produits périmés sont exclus par sécurité).
 * @param item article
 * @returns vrai si utilisable
 */
function isUsable(item: PantryItem): boolean {
  if (item.isPermanent) return true;
  const days = daysUntil(item.expiryDate);
  return days === null || days >= 0;
}

/**
 * Génère 3 recettes à partir du stock disponible.
 * @param request filtres choisis
 * @returns recettes (triées par urgence en mode anti-gaspi)
 */
export async function generateFromStock(request: RecipeRequest): Promise<GeneratedRecipe[]> {
  const usable = (await PantryRepository.findAvailableForRecipes()).filter(isUsable);
  if (!usable.some((item) => !item.isPermanent)) {
    throw new UserFacingError("Ajoute d'abord des produits non périmés à ton inventaire.");
  }
  const cleanRequest: RecipeRequest = { ...request, wish: sanitizeText(request.wish, LIMITS.wishMax) };
  const recipes = await GeminiService.generateRecipes(usable.slice(0, LIMITS.maxItemsForAi), cleanRequest);
  return request.antiWaste ? [...recipes].sort((a, b) => b.urgencyScore - a.urgencyScore) : recipes;
}

/**
 * Déduit de l'inventaire les quantités utilisées (hors articles permanents).
 * Les articles épuisés restent en base à 0 (affichés grisés, "à racheter").
 * @param recipe recette cuisinée
 * @returns bilan
 */
export async function cookRecipe(recipe: GeneratedRecipe): Promise<CookResult> {
  const result: CookResult = { updatedCount: 0, depleted: [], skipped: [] };
  await runInTransaction(async () => {
    for (const ingredient of recipe.ingredientsUsed) {
      if (ingredient.itemId === null) continue;
      const item = await PantryRepository.findById(ingredient.itemId);
      if (!item || item.isPermanent) continue;
      const used = convertQuantity(ingredient.quantityUsed, ingredient.unit, item.unit);
      if (used === null) {
        result.skipped.push(item.name);
        continue;
      }
      const remaining = Math.max(0, roundQuantity(item.quantity - used));
      await PantryRepository.updateQuantity(item.id, remaining);
      result.updatedCount++;
      if (remaining === 0 && item.quantity > 0) result.depleted.push(item);
    }
  });
  await refreshSilently();
  return result;
}

/**
 * Sauvegarde une recette en favori (sans doublon de titre).
 * @param recipe recette
 * @returns "saved" ou "duplicate"
 */
export async function saveRecipe(recipe: GeneratedRecipe): Promise<'saved' | 'duplicate'> {
  if (await RecipeRepository.existsByTitle(recipe.title)) return 'duplicate';
  await RecipeRepository.insert({
    title: recipe.title,
    prepTimeMinutes: recipe.prepTimeMinutes,
    ingredients: recipe.ingredientsUsed,
    steps: recipe.steps,
  });
  return 'saved';
}

/**
 * Supprime une recette favorite.
 * @param id identifiant
 */
export async function deleteSavedRecipe(id: number): Promise<void> {
  await RecipeRepository.remove(id);
}
