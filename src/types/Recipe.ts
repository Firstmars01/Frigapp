/**
 * Fichier : Recipe.ts
 * Rôle : types des recettes générées par l'IA et des recettes favorites.
 */

/** Ingrédient utilisé par une recette (itemId null = eau ou sel). */
export interface RecipeIngredient {
  itemId: number | null;
  name: string;
  quantityUsed: number;
  unit: string;
}

/** Recette proposée par l'IA. */
export interface GeneratedRecipe {
  title: string;
  prepTimeMinutes: number;
  urgencyScore: number;
  ingredientsUsed: RecipeIngredient[];
  steps: string[];
}

/** Recette sauvegardée en favori. */
export interface SavedRecipe {
  id: number;
  title: string;
  prepTimeMinutes: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  createdAt: string;
}

/** Paramètres de génération (0 minute = pas de limite). */
export interface RecipeRequest {
  antiWaste: boolean;
  maxPrepMinutes: number;
  wish: string;
}
