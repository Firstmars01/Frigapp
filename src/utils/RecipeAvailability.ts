/**
 * Fichier : RecipeAvailability.ts
 * Rôle : produits utilisables en recette (en stock et non périmés, ou permanents) et nettoyage
 * des produits imposés devenus indisponibles (supprimés, épuisés, périmés).
 */
import type { PantryItem } from '@/types/Pantry';
import { parseIsoDate } from '@/utils/DateUtils';

/**
 * Indique si un produit peut servir dans une recette (les périmés sont exclus par sécurité).
 * @param item produit
 * @param today date du jour (modifiable pour les tests)
 * @returns vrai si utilisable
 */
export function isUsableForRecipes(item: PantryItem, today: Date = new Date()): boolean {
  if (item.isPermanent) return true;
  if (item.quantity <= 0) return false;
  const expiry = parseIsoDate(item.expiryDate);
  if (!expiry) return true;
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return expiry.getTime() >= startOfDay.getTime();
}

/**
 * Garde seulement les produits imposés encore utilisables.
 * @param ids produits imposés
 * @param items produits de l'inventaire
 * @param today date du jour
 * @returns identifiants gardés et nombre de produits retirés
 */
export function pruneMustUse(ids: number[], items: PantryItem[], today: Date = new Date()): { kept: number[]; removed: number } {
  const usable = new Set(items.filter((item) => isUsableForRecipes(item, today)).map((item) => item.id));
  const kept = ids.filter((id) => usable.has(id));
  return { kept, removed: ids.length - kept.length };
}
