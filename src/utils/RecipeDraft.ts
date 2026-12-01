/**
 * Fichier : RecipeDraft.ts
 * Rôle : création des brouillons du formulaire de recette (vide ou depuis une recette existante).
 */
import { LIMITS } from '@/constants/Config';
import type { IngredientDraft, RecipeDraft, SavedRecipe } from '@/types/Recipe';
import { roundQuantity } from '@/utils/Sanitize';

/**
 * Crée un ingrédient vide.
 * @returns ingrédient de formulaire
 */
export function emptyIngredientDraft(): IngredientDraft {
  return { name: '', quantityText: '', unit: 'g', itemId: null };
}

/**
 * Crée un brouillon de recette vide (un ingrédient et une étape à remplir).
 * @returns brouillon
 */
export function emptyRecipeDraft(): RecipeDraft {
  return {
    title: '',
    servingsText: String(LIMITS.servingsDefault),
    prepTimeText: '',
    marinadeText: '',
    cookingText: '',
    totalTimeText: '',
    ingredients: [emptyIngredientDraft()],
    steps: [''],
  };
}

/**
 * Crée un brouillon pré-rempli depuis une recette enregistrée (modification).
 * @param recipe recette
 * @returns brouillon
 */
export function draftFromRecipe(recipe: SavedRecipe): RecipeDraft {
  return {
    title: recipe.title,
    servingsText: String(recipe.servings),
    prepTimeText: recipe.prepTimeMinutes ? String(recipe.prepTimeMinutes) : '',
    marinadeText: recipe.marinadeMinutes ? String(recipe.marinadeMinutes) : '',
    cookingText: recipe.cookingMinutes ? String(recipe.cookingMinutes) : '',
    totalTimeText: recipe.totalTimeMinutes ? String(recipe.totalTimeMinutes) : '',
    ingredients: recipe.ingredients.map((ingredient) => ({
      name: ingredient.name,
      quantityText: ingredient.quantityUsed > 0 ? String(roundQuantity(ingredient.quantityUsed)).replace('.', ',') : '',
      unit: ingredient.unit,
      itemId: ingredient.itemId,
    })),
    steps: [...recipe.steps],
  };
}
