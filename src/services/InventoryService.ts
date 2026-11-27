/**
 * Fichier : InventoryService.ts
 * Rôle : opérations métier sur l'inventaire (validation, écriture, mise à jour des rappels).
 */
import { UNIT_STEPS } from '@/constants/Categories';
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import type { PantryItem, PantryItemDraft } from '@/types/Pantry';
import { roundQuantity } from '@/utils/Sanitize';
import { LIMITS } from '@/constants/Config';
import { refreshSilently } from '@/services/NotificationService';
import { validatePantryDraft } from '@/services/PantryValidation';

/**
 * Ajoute un article après validation.
 * @param draft valeurs du formulaire
 * @returns identifiant créé
 */
export async function addItem(draft: PantryItemDraft): Promise<number> {
  const id = await PantryRepository.insert(validatePantryDraft(draft));
  await refreshSilently();
  return id;
}

/**
 * Ajoute plusieurs articles en une seule transaction (scan de ticket).
 * @param drafts brouillons
 * @returns nombre d'articles ajoutés
 */
export async function addItemsBatch(drafts: PantryItemDraft[]): Promise<number> {
  // Validation complète avant toute écriture : tout ou rien
  const inputs = drafts.map(validatePantryDraft);
  await runInTransaction(async () => {
    for (const input of inputs) await PantryRepository.insert(input);
  });
  await refreshSilently();
  return inputs.length;
}

/**
 * Modifie un article.
 * @param id identifiant
 * @param draft valeurs du formulaire
 */
export async function updateItem(id: number, draft: PantryItemDraft): Promise<void> {
  await PantryRepository.update(id, validatePantryDraft(draft));
  await refreshSilently();
}

/**
 * Augmente ou diminue la quantité d'un pas adapté à l'unité (jamais sous 0).
 * @param item article
 * @param direction +1 ou -1
 */
export async function stepQuantity(item: PantryItem, direction: 1 | -1): Promise<void> {
  const next = roundQuantity(item.quantity + direction * UNIT_STEPS[item.unit]);
  const bounded = Math.min(LIMITS.quantityMax, Math.max(0, next));
  await PantryRepository.updateQuantity(item.id, bounded);
  await refreshSilently();
}

/**
 * Supprime un article.
 * @param id identifiant
 */
export async function deleteItem(id: number): Promise<void> {
  await PantryRepository.remove(id);
  await refreshSilently();
}
