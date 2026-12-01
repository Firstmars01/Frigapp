/**
 * Fichier : RecipeService.ts
 * Rôle : génération de recettes depuis le stock, sauvegarde, création et modification
 * des recettes (la déduction du stock est dans CookingService).
 */
import { LIMITS } from '@/constants/Config';
import { RECIPE_THEMES } from '@/constants/RecipeOptions';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeHistoryRepository from '@/database/RecipeHistoryRepository';
import * as RecipeRepository from '@/database/RecipeRepository';
import type { CookedRecipe, GeneratedRecipe, RecipeDraft, RecipeRequest, SavedRecipeInput } from '@/types/Recipe';
import { UserFacingError, ValidationError } from '@/utils/Errors';
import { isUsableForRecipes, resolveMustUse, respectsMustUse } from '@/utils/RecipeAvailability';
import { removeKnownTitles } from '@/utils/RecipeDedup';
import { clampServings } from '@/utils/RecipeScaling';
import { sanitizeText } from '@/utils/Sanitize';
import * as GeminiService from '@/services/gemini/GeminiService';
import * as RecipePreferencesService from '@/services/RecipePreferencesService';
import { validateRecipeDraft } from '@/services/RecipeValidation';

/**
 * Nettoie les filtres reçus de l'écran (valeurs hors liste ignorées).
 * @param request filtres bruts
 * @returns filtres sûrs
 */
function cleanRequest(request: RecipeRequest): RecipeRequest {
  return {
    ...request,
    wish: sanitizeText(request.wish, LIMITS.wishMax),
    servings: clampServings(request.servings),
    theme: request.theme && (RECIPE_THEMES as readonly string[]).includes(request.theme) ? request.theme : null,
    difficulty: request.difficulty === 'elaborate' ? 'elaborate' : 'simple',
  };
}

/**
 * Génère 3 recettes à partir du stock disponible, sans reproposer une recette déjà cuisinée
 * (historique) ni enregistrée. Une recette générée mais jamais cuisinée peut revenir.
 * @param request filtres choisis
 * @returns recettes nouvelles (triées par urgence en mode anti-gaspi)
 */
export async function generateFromStock(request: RecipeRequest): Promise<GeneratedRecipe[]> {
  const usable = (await PantryRepository.findAvailableForRecipes()).filter((item) => isUsableForRecipes(item));
  if (!usable.some((item) => !item.isPermanent)) {
    throw new UserFacingError("Ajoute d'abord des produits non périmés à ton inventaire.");
  }
  // Validés avant l'appel à l'IA : une quantité impossible est signalée sans consommer d'appel
  const mustUse = resolveMustUse(request.mustUse, usable);
  const mustUseIds = new Set(mustUse.map((entry) => entry.itemId));
  // Les produits imposés sont toujours envoyés, même avec un très grand inventaire
  const sent = [...usable.filter((item) => mustUseIds.has(item.id)), ...usable.filter((item) => !mustUseIds.has(item.id))];
  const [utensils, historyTitles, saved] = await Promise.all([
    RecipePreferencesService.getUtensils(),
    RecipeHistoryRepository.findRecentTitles(LIMITS.historyMax),
    RecipeRepository.findAll(),
  ]);
  // Recettes cuisinées récemment d'abord : ce sont celles que l'IA risque le plus de reproposer
  const knownTitles = [...historyTitles, ...saved.map((recipe) => recipe.title)];
  const recipes = await GeminiService.generateRecipes(sent.slice(0, LIMITS.maxItemsForAi), cleanRequest(request), {
    utensils,
    avoidTitles: knownTitles.slice(0, LIMITS.avoidTitlesMax),
    mustUse,
  });
  const fresh = removeKnownTitles(recipes, knownTitles);
  if (fresh.length === 0) {
    throw new UserFacingError("L'IA n'a proposé que des recettes déjà vues. Relance, ou change de thème ou d'envie.");
  }
  // Priorité absolue : une recette qui oublie un produit imposé est écartée
  const respected = fresh.filter((recipe) => respectsMustUse(recipe.ingredientsUsed, mustUse));
  if (respected.length === 0) {
    throw new UserFacingError("L'IA n'a pas utilisé tous les produits imposés. Relance la génération.");
  }
  return request.antiWaste ? [...respected].sort((a, b) => b.urgencyScore - a.urgencyScore) : respected;
}

/**
 * Enregistre une recette générée (ou de l'historique) dans "Mes recettes", sans doublon de titre.
 * @param recipe titre, personnes, temps, ingrédients et étapes
 * @returns "saved" ou "duplicate"
 */
export async function saveRecipe(recipe: SavedRecipeInput): Promise<'saved' | 'duplicate'> {
  if (await RecipeRepository.existsByTitle(recipe.title)) return 'duplicate';
  await RecipeRepository.insert(recipe);
  return 'saved';
}

/**
 * Prépare une recette générée pour l'enregistrement.
 * @param recipe recette proposée par l'IA
 * @returns données à enregistrer
 */
export function toSavedInput(recipe: GeneratedRecipe): SavedRecipeInput {
  return {
    title: recipe.title,
    servings: recipe.servings,
    prepTimeMinutes: recipe.prepTimeMinutes,
    marinadeMinutes: recipe.marinadeMinutes,
    cookingMinutes: recipe.cookingMinutes,
    totalTimeMinutes: recipe.totalTimeMinutes,
    ingredients: recipe.ingredientsUsed,
    steps: recipe.steps,
  };
}

/**
 * Prépare une recette générée pour l'historique de cuisson.
 * @param recipe recette proposée par l'IA
 * @returns recette cuisinée
 */
export function toCookedRecipe(recipe: GeneratedRecipe): CookedRecipe {
  return { ...toSavedInput(recipe), urgencyScore: recipe.urgencyScore };
}

/**
 * Supprime une recette de l'historique.
 * @param id identifiant
 */
export async function deleteHistoryRecipe(id: number): Promise<void> {
  await RecipeHistoryRepository.remove(id);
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
