/**
 * Fichier : RecipeAvailability.ts
 * Rôle : produits utilisables en recette (en stock et non périmés, ou permanents) et produits
 * imposés avec quantité : valeur proposée, nettoyage, validation et vérification des recettes.
 */
import { LIMITS } from '@/constants/Config';
import type { PantryItem } from '@/types/Pantry';
import type { MustUseSelection, RecipeIngredient, ResolvedMustUse } from '@/types/Recipe';
import { parseIsoDate } from '@/utils/DateUtils';
import { ValidationError } from '@/utils/Errors';
import { formatQuantity } from '@/utils/Format';
import { parseQuantity, roundQuantity } from '@/utils/Sanitize';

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
 * Propose la quantité d'un produit imposé : tout le stock (vide pour un permanent).
 * @param item produit choisi
 * @returns sélection pré-remplie
 */
export function defaultMustUse(item: PantryItem): MustUseSelection {
  return { itemId: item.id, quantityText: item.isPermanent ? '' : String(roundQuantity(item.quantity)).replace('.', ',') };
}

/**
 * Garde seulement les produits imposés encore utilisables.
 * @param selections produits imposés
 * @param items produits de l'inventaire
 * @param today date du jour
 * @returns sélections gardées et nombre de produits retirés
 */
export function pruneMustUse(
  selections: MustUseSelection[],
  items: PantryItem[],
  today: Date = new Date(),
): { kept: MustUseSelection[]; removed: number } {
  const usable = new Set(items.filter((item) => isUsableForRecipes(item, today)).map((item) => item.id));
  const kept = selections.filter((selection) => usable.has(selection.itemId));
  return { kept, removed: selections.length - kept.length };
}

/**
 * Valide les produits imposés (5 maximum) : quantité positive, jamais plus que le stock
 * (sauf produit permanent), vide = quantité libre. Produits inconnus ou indisponibles ignorés.
 * @param selections produits imposés saisis
 * @param items produits de l'inventaire
 * @returns produits imposés prêts pour l'IA
 * @throws ValidationError en nommant le produit concerné
 */
export function resolveMustUse(selections: MustUseSelection[], items: PantryItem[]): ResolvedMustUse[] {
  const byId = new Map(items.filter((item) => isUsableForRecipes(item)).map((item) => [item.id, item]));
  const resolved: ResolvedMustUse[] = [];
  for (const { itemId, quantityText } of selections) {
    const item = byId.get(itemId);
    if (!item || resolved.some((entry) => entry.itemId === itemId)) continue;
    let quantity: number | null = null;
    if (quantityText.trim() !== '') {
      quantity = parseQuantity(quantityText);
      if (quantity === null || quantity <= 0) throw new ValidationError(`Quantité invalide pour « ${item.name} ».`);
      if (!item.isPermanent && quantity > item.quantity) {
        throw new ValidationError(`Quantité de « ${item.name} » supérieure au stock (${formatQuantity(item.quantity)} ${item.unit}).`);
      }
    }
    resolved.push({ itemId, name: item.name, quantity, unit: item.unit });
    if (resolved.length === LIMITS.mustUseMax) break;
  }
  return resolved;
}

/**
 * Indique si une recette utilise tous les produits imposés.
 * @param ingredients ingrédients de la recette
 * @param mustUse produits imposés
 * @returns vrai si aucun ne manque
 */
export function respectsMustUse(ingredients: RecipeIngredient[], mustUse: ResolvedMustUse[]): boolean {
  const used = new Set(ingredients.map((ingredient) => ingredient.itemId));
  return mustUse.every((entry) => used.has(entry.itemId));
}
