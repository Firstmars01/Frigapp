/**
 * Fichier : Recipe.ts
 * Rôle : types des recettes générées par l'IA, des recettes enregistrées et du formulaire
 * de création / modification.
 */
import type { RecipeDifficulty, RecipeTheme, Utensil } from '@/constants/RecipeOptions';

/** Ingrédient utilisé par une recette (itemId null = eau ou sel). */
export interface RecipeIngredient {
  itemId: number | null;
  name: string;
  quantityUsed: number;
  unit: string;
}

/** Recette proposée par l'IA (prepTimeMinutes = temps actif, totalTimeMinutes = marinade comprise). */
export interface GeneratedRecipe {
  title: string;
  servings: number;
  prepTimeMinutes: number;
  marinadeMinutes: number | null;
  cookingMinutes: number | null;
  totalTimeMinutes: number;
  urgencyScore: number;
  ingredientsUsed: RecipeIngredient[];
  steps: string[];
}

/** Recette sauvegardée en favori. */
export interface SavedRecipe {
  id: number;
  title: string;
  servings: number;
  prepTimeMinutes: number | null;
  marinadeMinutes: number | null;
  cookingMinutes: number | null;
  totalTimeMinutes: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  createdAt: string;
}

/** Recette de l'historique des générations (distincte des recettes enregistrées). */
export interface HistoryRecipe {
  id: number;
  title: string;
  servings: number;
  prepTimeMinutes: number | null;
  marinadeMinutes: number | null;
  cookingMinutes: number | null;
  totalTimeMinutes: number | null;
  urgencyScore: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  createdAt: string;
}

/** Recette cuisinée, telle qu'elle entre dans l'historique (doses réellement cuisinées). */
export type CookedRecipe = Omit<HistoryRecipe, 'id' | 'createdAt'>;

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
  servingsText: string;
  prepTimeText: string;
  marinadeText: string;
  cookingText: string;
  totalTimeText: string;
  ingredients: IngredientDraft[];
  steps: string[];
}

/** Paramètres de génération. */
export interface RecipeRequest {
  antiWaste: boolean;
  // Minutes de temps actif maximum ; 0 = peu importe
  maxPrepMinutes: number;
  // Marinade longue (4 h à 48 h) et cuisson longue (2 h à 8 h), combinables
  longMarinade: boolean;
  longCooking: boolean;
  wish: string;
  servings: number;
  theme: RecipeTheme | null;
  // Produits imposés avec leur quantité (5 maximum), prioritaires sur les autres filtres
  mustUse: MustUseSelection[];
  difficulty: RecipeDifficulty;
}

/** Produit imposé tel que saisi dans les filtres (quantité vide = libre). */
export interface MustUseSelection {
  itemId: number;
  quantityText: string;
}

/** Produit imposé validé, envoyé à l'IA (quantité null = libre, unité du produit). */
export interface ResolvedMustUse {
  itemId: number;
  name: string;
  quantity: number | null;
  unit: string;
}

/** Contexte ajouté au message envoyé à l'IA. */
export interface RecipePromptContext {
  utensils: Utensil[];
  avoidTitles: string[];
  mustUse: ResolvedMustUse[];
}
