/**
 * Fichier : RecipeDraft.ts
 * Rôle : création des brouillons du formulaire de recette (vide ou depuis une recette existante).
 */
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
  return { title: '', prepTimeText: '', ingredients: [emptyIngredientDraft()], steps: [''] };
}

/**
 * Crée un brouillon pré-rempli depuis une recette enregistrée (modification).
 * @param recipe recette
 * @returns brouillon
 */
export function draftFromRecipe(recipe: SavedRecipe): RecipeDraft {
  return {
    title: recipe.title,
    prepTimeText: recipe.prepTimeMinutes ? String(recipe.prepTimeMinutes) : '',
    ingredients: recipe.ingredients.map((ingredient) => ({
      name: ingredient.name,
      quantityText: ingredient.quantityUsed > 0 ? String(roundQuantity(ingredient.quantityUsed)).replace('.', ',') : '',
      unit: ingredient.unit,
      itemId: ingredient.itemId,
    })),
    steps: [...recipe.steps],
  };
}
