/**
 * Fichier : Recipe.ts
 * Rôle : types des recettes générées par l'IA, des recettes enregistrées et du formulaire
 * de création / modification.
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

/** Données d'une recette à enregistrer (validées). */
export type SavedRecipeInput = Omit<SavedRecipe, 'id' | 'createdAt'>;

/** Ingrédient tel que saisi dans le formulaire de recette. */
export interface IngredientDraft {
  name: string;
  quantityText: string;
  unit: string;
  itemId: number | null;
}

/** Valeurs brutes du formulaire de recette (validées ensuite par RecipeValidation). */
export interface RecipeDraft {
  title: string;
  prepTimeText: string;
  ingredients: IngredientDraft[];
  steps: string[];
}

/** Paramètres de génération (0 minute = pas de limite). */
export interface RecipeRequest {
  antiWaste: boolean;
  maxPrepMinutes: number;
  wish: string;
}
