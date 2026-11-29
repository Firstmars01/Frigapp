/**
 * Fichier : ShoppingService.ts
 * Rôle : liste de courses (ajout manuel, depuis un article épuisé ou depuis l'inventaire,
 * rangement des achats dans l'inventaire).
 */
import { UNIT_DEFAULT_QUANTITY } from '@/constants/Categories';
import { LIMITS } from '@/constants/Config';
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import * as ShoppingRepository from '@/database/ShoppingRepository';
import type { PantryItem } from '@/types/Pantry';
import type { ShoppingDraft } from '@/types/Shopping';
import { buildShoppingInputs, type ShoppingSelection } from '@/utils/ShoppingSelection';
import { roundQuantity } from '@/utils/Sanitize';
import { convertQuantity } from '@/utils/UnitConversion';
import { refreshSilently } from '@/services/NotificationService';
import { validateShoppingDraft } from '@/services/PantryValidation';

/**
 * Ajoute un produit saisi manuellement.
 * @param draft valeurs du formulaire
 * @returns "added" ou "exists" si déjà dans la liste
 */
export async function addManual(draft: ShoppingDraft): Promise<'added' | 'exists'> {
  const input = validateShoppingDraft(draft);
  if (await ShoppingRepository.existsPendingByName(input.name)) return 'exists';
  await ShoppingRepository.insert(input);
  return 'added';
}

/**
 * Ajoute des articles de l'inventaire (ex : épuisés) à la liste, sans doublon.
 * @param items articles
 * @returns nombre de lignes ajoutées
 */
export async function addFromPantryItems(items: PantryItem[]): Promise<number> {
  let added = 0;
  for (const item of items) {
    if (await ShoppingRepository.existsPendingByName(item.name)) continue;
    await ShoppingRepository.insert({
      name: item.name,
      quantity: UNIT_DEFAULT_QUANTITY[item.unit],
      unit: item.unit,
      category: item.category,
      pantryItemId: item.id,
    });
    added++;
  }
  return added;
}

/**
 * Ajoute à la liste les produits de l'inventaire choisis, avec leur quantité (tout ou rien).
 * Les lignes restent reliées au produit : "Ranger" le réapprovisionnera au lieu d'en créer un autre.
 * @param selections produits cochés et quantités
 * @returns nombre de lignes ajoutées (les produits déjà dans la liste sont ignorés)
 * @throws ValidationError si une quantité ou une unité est invalide
 */
export async function addFromSelection(selections: ShoppingSelection[]): Promise<number> {
  const inputs = buildShoppingInputs(selections);
  let added = 0;
  await runInTransaction(async () => {
    for (const input of inputs) {
      if (await ShoppingRepository.existsPendingByName(input.name)) continue;
      await ShoppingRepository.insert(input);
      added++;
    }
  });
  return added;
}

/**
 * Coche ou décoche une ligne.
 * @param id identifiant
 * @param checked nouvel état
 */
export async function toggleChecked(id: number, checked: boolean): Promise<void> {
  await ShoppingRepository.setChecked(id, checked);
}

/**
 * Supprime une ligne.
 * @param id identifiant
 */
export async function removeItem(id: number): Promise<void> {
  await ShoppingRepository.remove(id);
}

/**
 * Range les produits cochés : réapprovisionne l'article lié s'il existe (unités compatibles),
 * sinon crée un nouvel article. Les lignes rangées sont retirées de la liste.
 * @returns nombre de produits rangés
 */
export async function storeCheckedItems(): Promise<number> {
  const checked = await ShoppingRepository.findChecked();
  await runInTransaction(async () => {
    for (const line of checked) {
      const linked = line.pantryItemId !== null ? await PantryRepository.findById(line.pantryItemId) : null;
      const added = linked ? convertQuantity(line.quantity, line.unit, linked.unit) : null;
      if (linked && added !== null) {
        const total = Math.min(LIMITS.quantityMax, roundQuantity(linked.quantity + added));
        await PantryRepository.updateQuantity(linked.id, total);
      } else {
        await PantryRepository.insert({
          name: line.name,
          category: line.category,
          quantity: line.quantity,
          unit: line.unit,
          expiryDate: null,
          isPermanent: false,
          barcode: null,
          imageUrl: null,
        });
      }
      await ShoppingRepository.remove(line.id);
    }
  });
  await refreshSilently();
  return checked.length;
}
