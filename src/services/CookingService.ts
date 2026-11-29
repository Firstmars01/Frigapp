/**
 * Fichier : CookingService.ts
 * Rôle : déduction du stock après avoir cuisiné une recette, en mode rapide (doses de la
 * recette) ou ajusté (doses corrigées par l'utilisateur, sans modifier la recette).
 */
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import type { PantryItem } from '@/types/Pantry';
import type { RecipeIngredient } from '@/types/Recipe';
import { buildCookLines, computeDeductions, type CookLine } from '@/utils/CookPlan';
import { refreshSilently } from '@/services/NotificationService';

/** Bilan affiché après la déduction. */
export interface CookResult {
  updatedCount: number;
  depleted: PantryItem[];
  unlinked: string[];
  incompatible: string[];
  invalid: string[];
}

/**
 * Prépare les lignes modifiables d'une recette, reliées à l'inventaire actuel.
 * @param ingredients ingrédients de la recette
 * @returns lignes de cuisson
 */
export async function loadCookLines(ingredients: RecipeIngredient[]): Promise<CookLine[]> {
  return buildCookLines(ingredients, await PantryRepository.findAll());
}

/**
 * Déduit du stock les quantités des lignes (tout ou rien, en transaction).
 * Les produits épuisés restent en base à 0 (affichés "à racheter").
 * @param lines lignes de cuisson (éventuellement modifiées)
 * @returns bilan
 */
export async function cookLines(lines: CookLine[]): Promise<CookResult> {
  const result: CookResult = { updatedCount: 0, depleted: [], unlinked: [], incompatible: [], invalid: [] };
  await runInTransaction(async () => {
    // Relecture dans la transaction : le stock a pu changer depuis l'ouverture de la fenêtre
    const plan = computeDeductions(lines, await PantryRepository.findAll());
    for (const update of plan.updates) {
      await PantryRepository.updateQuantity(update.item.id, update.remaining);
      if (update.remaining === 0 && update.item.quantity > 0) result.depleted.push(update.item);
    }
    result.updatedCount = plan.updates.length;
    result.unlinked = plan.unlinked;
    result.incompatible = plan.incompatible;
    result.invalid = plan.invalid;
  });
  await refreshSilently();
  return result;
}

/**
 * Mode rapide : déduit directement les doses de la recette.
 * @param ingredients ingrédients de la recette
 * @returns bilan
 */
export async function cookIngredients(ingredients: RecipeIngredient[]): Promise<CookResult> {
  return cookLines(await loadCookLines(ingredients));
}
