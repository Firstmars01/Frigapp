/**
 * Fichier : RecipeService.ts
 * Rôle : génération de recettes depuis le stock, sauvegarde, création et modification
 * des recettes (la déduction du stock est dans CookingService).
 */
import { LIMITS } from '@/constants/Config';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeRepository from '@/database/RecipeRepository';
import type { PantryItem } from '@/types/Pantry';
import type { GeneratedRecipe, RecipeDraft, RecipeRequest } from '@/types/Recipe';
import { daysUntil } from '@/utils/DateUtils';
import { UserFacingError, ValidationError } from '@/utils/Errors';
import { sanitizeText } from '@/utils/Sanitize';
import * as GeminiService from '@/services/gemini/GeminiService';
import { validateRecipeDraft } from '@/services/RecipeValidation';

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
 * Crée une recette manuelle.
 * @param draft valeurs du formulaire
 * @returns identifiant créé
 * @throws ValidationError si invalide ou si le titre est déjà pris
 */
export async function createRecipe(draft: RecipeDraft): Promise<number> {
  const input = validateRecipeDraft(draft);
  if (await RecipeRepository.existsByTitle(input.title)) throw new ValidationError('Une recette porte déjà ce nom.');
  return RecipeRepository.insert(input);
}

/**
 * Modifie une recette enregistrée.
 * @param id identifiant
 * @param draft valeurs du formulaire
 * @throws ValidationError si invalide ou si le titre est pris par une autre recette
 */
export async function updateRecipe(id: number, draft: RecipeDraft): Promise<void> {
  const input = validateRecipeDraft(draft);
  if (await RecipeRepository.existsByTitle(input.title, id)) throw new ValidationError('Une recette porte déjà ce nom.');
  await RecipeRepository.update(id, input);
}

/**
 * Supprime une recette favorite.
 * @param id identifiant
 */
export async function deleteSavedRecipe(id: number): Promise<void> {
  await RecipeRepository.remove(id);
}
