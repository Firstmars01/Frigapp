/**
 * Fichier : IngredientMatching.ts
 * Rôle : retrouve le produit de l'inventaire correspondant à un ingrédient de recette :
 * d'abord par son numéro, puis par son nom (sans accents ni majuscules) en secours.
 */
import type { PantryItem } from '@/types/Pantry';
import type { RecipeIngredient } from '@/types/Recipe';
import { normalizeForSearch } from '@/utils/TextSearch';

/**
 * Compare deux produits : en stock d'abord, puis péremption la plus proche, sans date en dernier.
 * @param a premier produit
 * @param b second produit
 * @returns nombre négatif si a passe avant b
 */
function comparePriority(a: PantryItem, b: PantryItem): number {
  const stockA = isAvailable(a) ? 0 : 1;
  const stockB = isAvailable(b) ? 0 : 1;
  if (stockA !== stockB) return stockA - stockB;
  if (a.expiryDate === b.expiryDate) return a.id - b.id;
  if (a.expiryDate === null) return 1;
  if (b.expiryDate === null) return -1;
  // Les dates ISO "YYYY-MM-DD" se comparent correctement comme du texte
  return a.expiryDate < b.expiryDate ? -1 : 1;
}

/**
 * Indique si un produit peut encore être utilisé (en stock ou permanent).
 * @param item produit
 * @returns vrai si disponible
 */
function isAvailable(item: PantryItem): boolean {
  return item.quantity > 0 || item.isPermanent;
}

/**
 * Trouve le produit à déduire pour un ingrédient.
 * Le produit relié par numéro est prioritaire s'il est disponible ; s'il est épuisé,
 * un produit du même nom en stock passe devant (cas d'un produit racheté et ressaisi).
 * @param ingredient ingrédient de la recette
 * @param items produits de l'inventaire
 * @returns produit correspondant, ou null si aucun
 */
export function findPantryMatch(ingredient: RecipeIngredient, items: PantryItem[]): PantryItem | null {
  const byId = ingredient.itemId === null ? undefined : items.find((item) => item.id === ingredient.itemId);
  if (byId && isAvailable(byId)) return byId;
  const wanted = normalizeForSearch(ingredient.name);
  const sameName = wanted ? items.filter((item) => normalizeForSearch(item.name) === wanted) : [];
  const best = [...sameName].sort(comparePriority)[0];
  if (best && isAvailable(best)) return best;
  return byId ?? best ?? null;
}
