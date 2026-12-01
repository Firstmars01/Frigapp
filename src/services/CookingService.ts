/**
 * Fichier : CookingService.ts
 * Rôle : déduction du stock après avoir cuisiné une recette, en mode rapide (doses de la
 * recette) ou ajusté (doses corrigées par l'utilisateur, sans modifier la recette), et
 * annulation de la dernière cuisson pendant 24 h. Chaque cuisson alimente l'historique.
 */
import { LIMITS, SETTING_KEYS } from '@/constants/Config';
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeHistoryRepository from '@/database/RecipeHistoryRepository';
import * as SettingsRepository from '@/database/SettingsRepository';
import type { PantryItem } from '@/types/Pantry';
import type { CookedRecipe, RecipeIngredient } from '@/types/Recipe';
import { buildCookLines, computeDeductions, type CookLine } from '@/utils/CookPlan';
import { UserFacingError } from '@/utils/Errors';
import { sanitizeText } from '@/utils/Sanitize';
import { buildLastCook, computeRestores, parseLastCook, type HistoryChange, type LastCook } from '@/utils/UndoPlan';
import { refreshSilently } from '@/services/NotificationService';

/** Bilan affiché après la déduction. */
export interface CookResult {
  updatedCount: number;
  depleted: PantryItem[];
  unlinked: string[];
  incompatible: string[];
  invalid: string[];
  emptied: string[];
  // Nombre de produits que l'annulation remettrait en stock
  restorable: number;
}

// Écrans à prévenir quand la dernière cuisson change (bandeau "Annuler")
const lastCookListeners = new Set<() => void>();

/**
 * S'abonne aux changements de la dernière cuisson.
 * @param listener fonction appelée à chaque changement
 * @returns fonction de désabonnement
 */
export function subscribeLastCook(listener: () => void): () => void {
  lastCookListeners.add(listener);
  return () => {
    lastCookListeners.delete(listener);
  };
}

/** Prévient les écrans abonnés. */
function notifyLastCook(): void {
  for (const listener of lastCookListeners) listener();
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
 * Ajoute la recette cuisinée à l'historique, ou met sa date à jour si elle y est déjà.
 * @param recipe recette cuisinée
 * @param cookedAt date de cuisson
 * @returns changement à annuler
 */
async function recordInHistory(recipe: CookedRecipe, cookedAt: string): Promise<HistoryChange> {
  const existing = await RecipeHistoryRepository.findByTitle(recipe.title);
  if (existing) {
    await RecipeHistoryRepository.setDate(existing.id, cookedAt);
    return { id: existing.id, created: false, previousDate: existing.createdAt };
  }
  const id = await RecipeHistoryRepository.insert(recipe, cookedAt);
  return { id, created: true, previousDate: null };
}

/**
 * Annule le changement apporté à l'historique par une cuisson.
 * @param change entrée créée ou date modifiée
 */
async function revertHistory(change: HistoryChange): Promise<void> {
  if (change.created) await RecipeHistoryRepository.remove(change.id);
  else if (change.previousDate) await RecipeHistoryRepository.setDate(change.id, change.previousDate);
}

/**
 * Déduit du stock les quantités des lignes (tout ou rien, en transaction) et mémorise ce qui a
 * été retiré pour pouvoir l'annuler. Les produits épuisés restent en base à 0 ("à racheter").
 * La recette entre dans l'historique (ou sa date est mise à jour si elle y est déjà).
 * @param lines lignes de cuisson (éventuellement modifiées)
 * @param recipe recette cuisinée (titre, temps, doses réellement cuisinées)
 * @returns bilan
 */
export async function cookLines(lines: CookLine[], recipe: CookedRecipe): Promise<CookResult> {
  const result: CookResult = { updatedCount: 0, depleted: [], unlinked: [], incompatible: [], invalid: [], emptied: [], restorable: 0 };
  await runInTransaction(async () => {
    // Relecture dans la transaction : le stock a pu changer depuis l'ouverture de la fenêtre
    const plan = computeDeductions(lines, await PantryRepository.findAll());
    for (const update of plan.updates) {
      await PantryRepository.updateQuantity(update.item.id, update.remaining);
      if (update.remaining === 0 && update.item.quantity > 0) result.depleted.push(update.item);
    }
    result.updatedCount = plan.updates.length;
    const now = new Date();
    const history = await recordInHistory(recipe, now.toISOString());
    const lastCook = buildLastCook(sanitizeText(recipe.title, LIMITS.recipeTitleMax), plan.updates, now, history);
    // Toujours remplacée : une cuisson sans retrait ne doit pas permettre d'annuler la précédente
    // Toujours remplacée : la cuisson touche au moins l'historique, donc elle est annulable
    await SettingsRepository.setSetting(SETTING_KEYS.lastCook, JSON.stringify(lastCook));
    result.restorable = lastCook.restores.length;
    result.unlinked = plan.unlinked;
    result.incompatible = plan.incompatible;
    result.invalid = plan.invalid;
    result.emptied = plan.emptied;
  });
  await refreshSilently();
  notifyLastCook();
  return result;
}

/**
 * Mode rapide : déduit directement les doses de la recette.
 * @param recipe recette cuisinée (ses ingrédients sont les doses à déduire)
 * @returns bilan
 */
export async function cookRecipe(recipe: CookedRecipe): Promise<CookResult> {
  return cookLines(await loadCookLines(recipe.ingredients), recipe);
}

/**
 * Renvoie la dernière cuisson encore annulable.
 * @returns cuisson de moins de 24 h, ou null
 */
export async function getLastCook(): Promise<LastCook | null> {
  return parseLastCook(await SettingsRepository.getSetting(SETTING_KEYS.lastCook), new Date());
}

/**
 * Annule la dernière cuisson : rajoute au stock les quantités retirées (une seule fois).
 * @returns nombre de produits remis en stock
 * @throws UserFacingError s'il n'y a plus rien à annuler
 */
export async function undoLastCook(): Promise<number> {
  let restored = 0;
  await runInTransaction(async () => {
    const lastCook = parseLastCook(await SettingsRepository.getSetting(SETTING_KEYS.lastCook), new Date());
    if (!lastCook) throw new UserFacingError('Plus rien à annuler (24 h maximum après la cuisson).');
    for (const { item, quantity } of computeRestores(lastCook, await PantryRepository.findAll())) {
      await PantryRepository.updateQuantity(item.id, quantity);
      restored++;
    }
    if (lastCook.history) await revertHistory(lastCook.history);
    await SettingsRepository.setSetting(SETTING_KEYS.lastCook, '');
  });
  await refreshSilently();
  notifyLastCook();
  return restored;
}
