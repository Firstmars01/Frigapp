/**
 * Fichier : RecipeDedup.ts
 * Rôle : retire les recettes déjà vues (même titre sans accents ni majuscules), pour ne jamais
 * reproposer une recette de l'historique ou des recettes enregistrées.
 */
import { normalizeForSearch } from '@/utils/TextSearch';

/**
 * Garde seulement les recettes dont le titre est nouveau (y compris entre elles).
 * @param recipes recettes proposées
 * @param knownTitles titres déjà connus
 * @returns recettes nouvelles, dans le même ordre
 */
export function removeKnownTitles<T extends { title: string }>(recipes: T[], knownTitles: string[]): T[] {
  const seen = new Set(knownTitles.map(normalizeForSearch));
  return recipes.filter((recipe) => {
    const key = normalizeForSearch(recipe.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
