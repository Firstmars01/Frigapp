/**
 * Fichier : RecipeJson.ts
 * Rôle : lecture sûre des colonnes JSON des recettes (ingrédients, étapes), partagée par les
 * recettes enregistrées et l'historique : une donnée corrompue donne une liste vide.
 */
import { z } from 'zod';
import type { RecipeIngredient } from '@/types/Recipe';

const IngredientsSchema = z.array(
  z.object({
    itemId: z.number().nullable(),
    name: z.string(),
    quantityUsed: z.number(),
    unit: z.string(),
  }),
);
const StepsSchema = z.array(z.string());

/**
 * Lit une colonne JSON et la valide.
 * @param json texte JSON
 * @param schema schéma attendu
 * @returns valeur validée, ou tableau vide si invalide
 */
function parseJsonColumn<T>(json: string, schema: z.ZodType<T[]>): T[] {
  try {
    const result = schema.safeParse(JSON.parse(json));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

/**
 * Lit la colonne des ingrédients.
 * @param json texte JSON
 * @returns ingrédients valides
 */
export function parseIngredientsJson(json: string): RecipeIngredient[] {
  return parseJsonColumn<RecipeIngredient>(json, IngredientsSchema);
}

/**
 * Lit la colonne des étapes.
 * @param json texte JSON
 * @returns étapes valides
 */
export function parseStepsJson(json: string): string[] {
  return parseJsonColumn<string>(json, StepsSchema);
}
