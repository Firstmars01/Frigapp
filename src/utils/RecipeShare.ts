/**
 * Fichier : RecipeShare.ts
 * Rôle : mise en forme d'une recette en texte simple, pour la partager par message.
 */
import type { RecipeIngredient } from '@/types/Recipe';
import { formatQuantity, formatRecipeTimeline, timesOf } from '@/utils/Format';

/** Recette à partager (générée, enregistrée ou cuisinée). */
export interface ShareableRecipe {
  title: string;
  servings: number;
  prepTimeMinutes: number | null;
  marinadeMinutes: number | null;
  cookingMinutes: number | null;
  totalTimeMinutes: number | null;
  ingredients: RecipeIngredient[];
  steps: string[];
}

/**
 * Écrit une ligne d'ingrédient (sans dose pour un ingrédient "à volonté").
 * @param ingredient ingrédient
 * @returns ligne, ex : "- Bœuf : 800 g"
 */
function ingredientLine(ingredient: RecipeIngredient): string {
  return ingredient.quantityUsed > 0
    ? `- ${ingredient.name} : ${formatQuantity(ingredient.quantityUsed)} ${ingredient.unit}`
    : `- ${ingredient.name}`;
}

/**
 * Met une recette en forme pour un partage par message.
 * @param recipe recette
 * @returns texte prêt à envoyer
 */
export function formatRecipeForSharing(recipe: ShareableRecipe): string {
  const times = formatRecipeTimeline(timesOf(recipe));
  const lines = [recipe.title, [`Pour ${recipe.servings} personne${recipe.servings > 1 ? 's' : ''}`, times].filter(Boolean).join(' - ')];
  lines.push('', 'Ingrédients :', ...recipe.ingredients.map(ingredientLine));
  if (recipe.steps.length > 0) lines.push('', 'Étapes :', ...recipe.steps.map((step, index) => `${index + 1}. ${step}`));
  lines.push('', 'Recette Frigapp');
  return lines.join('\n');
}
