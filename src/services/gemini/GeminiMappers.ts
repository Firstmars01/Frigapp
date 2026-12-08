/**
 * Fichier : GeminiMappers.ts
 * Rôle : validation stricte (zod) et nettoyage des réponses de l'IA avant tout usage.
 * Une réponse d'IA n'est jamais considérée comme fiable.
 */
import { z } from 'zod';
import { LIMITS } from '@/constants/Config';
import type { DetectedItem, PantryItem } from '@/types/Pantry';
import type { GeneratedRecipe, RecipeIngredient } from '@/types/Recipe';
import { fixIngredientQuantity } from '@/utils/IngredientSanity';
import { isCategory, parseQuantity, sanitizeText } from '@/utils/Sanitize';
import { normalizeRecipeUnit, normalizeUnit } from '@/utils/UnitConversion';
import { GeminiError } from '@/services/gemini/GeminiClient';

const DetectedItemsSchema = z.array(
  z.object({ name: z.string(), category: z.string(), quantity: z.number(), unit: z.string() }),
);

const RecipesSchema = z.array(
  z.object({
    title: z.string(),
    prep_time_minutes: z.number(),
    marinade_minutes: z.number().optional(),
    cooking_minutes: z.number().optional(),
    total_time_minutes: z.number().optional(),
    urgency_score: z.number(),
    ingredients_used: z.array(
      z.object({
        item_id: z.number().nullable().optional(),
        name: z.string(),
        quantity_used: z.number(),
        unit: z.string(),
      }),
    ),
    steps: z.array(z.string()),
  }),
);

// Ingrédients tolérés hors inventaire
const FREE_INGREDIENT = /^(eau|sel)\b/i;

/**
 * Borne un nombre entier.
 * @param value valeur
 * @param min minimum
 * @param max maximum
 * @returns entier borné
 */
function clampInt(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Valide et nettoie les articles détectés sur une photo.
 * @param raw JSON renvoyé par l'IA
 * @returns articles valides
 */
export function toDetectedItems(raw: unknown): DetectedItem[] {
  const parsed = DetectedItemsSchema.safeParse(raw);
  if (!parsed.success) throw new GeminiError('bad_response', "Réponse de l'IA inattendue. Réessaie.");
  return parsed.data
    .map((entry) => ({
      name: sanitizeText(entry.name, LIMITS.nameMax),
      category: isCategory(entry.category) ? entry.category : 'Placard',
      quantity: parseQuantity(entry.quantity) ?? 1,
      unit: normalizeUnit(entry.unit) ?? 'unité',
    }))
    .filter((item) => item.name.length > 0)
    .slice(0, LIMITS.maxDetectedItems);
}

/**
 * Lit une durée facultative renvoyée par l'IA.
 * @param value minutes, ou absent
 * @param max durée maximale
 * @returns minutes entières bornées, ou null si absente ou nulle
 */
function optionalMinutes(value: number | undefined, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return null;
  return clampInt(value, 1, max);
}

/**
 * Valide les recettes et écarte celles qui utilisent un ingrédient absent de l'inventaire.
 * @param raw JSON renvoyé par l'IA
 * @param items produits réellement envoyés à l'IA
 * @param servings nombre de personnes demandé
 * @returns recettes fiables
 */
export function toGeneratedRecipes(raw: unknown, items: PantryItem[], servings: number): GeneratedRecipe[] {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const parsed = RecipesSchema.safeParse(raw);
  if (!parsed.success) throw new GeminiError('bad_response', "Réponse de l'IA inattendue. Réessaie.");

  return parsed.data
    .map((recipe) => {
      const ingredients: RecipeIngredient[] = recipe.ingredients_used.map((entry) => {
        const item = typeof entry.item_id === 'number' ? (itemsById.get(entry.item_id) ?? null) : null;
        const ingredient: RecipeIngredient = {
          itemId: item?.id ?? null,
          name: sanitizeText(entry.name, LIMITS.nameMax),
          quantityUsed: parseQuantity(entry.quantity_used) ?? 0,
          // Unité ramenée à une écriture connue (c. à s., g...) pour la déduction du stock
          unit: normalizeRecipeUnit(entry.unit) ?? sanitizeText(entry.unit, 20),
        };
        // Corrige les erreurs d'unité ("500 kg" au lieu de 500 g) et les dépassements de stock
        return fixIngredientQuantity(ingredient, item);
      });
      const prepTimeMinutes = clampInt(recipe.prep_time_minutes, 1, LIMITS.prepTimeMaxMinutes);
      return {
        title: sanitizeText(recipe.title, LIMITS.recipeTitleMax),
        servings,
        prepTimeMinutes,
        marinadeMinutes: optionalMinutes(recipe.marinade_minutes, LIMITS.marinadeMaxMinutes),
        cookingMinutes: optionalMinutes(recipe.cooking_minutes, LIMITS.cookingMaxMinutes),
        totalTimeMinutes: clampInt(recipe.total_time_minutes ?? prepTimeMinutes, prepTimeMinutes, LIMITS.totalTimeMaxMinutes),
        urgencyScore: clampInt(recipe.urgency_score, 0, 100),
        ingredientsUsed: ingredients,
        steps: recipe.steps.map((step) => sanitizeText(step, LIMITS.stepMax)).filter(Boolean).slice(0, 30),
      };
    })
    .filter(
      (recipe) =>
        recipe.title.length > 0 &&
        recipe.steps.length > 0 &&
        recipe.ingredientsUsed.every((i) => i.itemId !== null || FREE_INGREDIENT.test(i.name)),
    );
}
