/**
 * Fichier : PantryValidation.ts
 * Rôle : validation des saisies (inventaire et courses) avant écriture en base.
 */
import { LIMITS } from '@/constants/Config';
import type { PantryItemDraft, PantryItemInput } from '@/types/Pantry';
import type { ShoppingDraft, ShoppingItemInput } from '@/types/Shopping';
import { parseIsoDate } from '@/utils/DateUtils';
import { ValidationError } from '@/utils/Errors';
import { isCategory, isSafeImageUrl, isUnit, isValidBarcode, parseQuantity, sanitizeText } from '@/utils/Sanitize';

/**
 * Valide un nom de produit.
 * @param raw nom saisi
 * @returns nom nettoyé
 */
function validateName(raw: string): string {
  const name = sanitizeText(raw, LIMITS.nameMax);
  if (!name) throw new ValidationError('Le nom du produit est obligatoire.');
  return name;
}

/**
 * Valide une quantité saisie (un champ laissé vide vaut 1).
 * @param raw texte saisi
 * @returns quantité
 */
function validateQuantity(raw: string): number {
  if (raw.trim() === '') return 1;
  const quantity = parseQuantity(raw);
  if (quantity === null) throw new ValidationError(`Quantité invalide (nombre entre 0 et ${LIMITS.quantityMax}).`);
  return quantity;
}

/**
 * Valide un brouillon d'article d'inventaire.
 * @param draft valeurs du formulaire
 * @returns données prêtes pour la base
 * @throws ValidationError avec un message clair
 */
export function validatePantryDraft(draft: PantryItemDraft): PantryItemInput {
  if (!isCategory(draft.category)) throw new ValidationError('Zone de stockage invalide.');
  if (!isUnit(draft.unit)) throw new ValidationError('Unité invalide.');
  if (draft.expiryDate !== null && !parseIsoDate(draft.expiryDate)) {
    throw new ValidationError('Date de péremption invalide.');
  }
  return {
    name: validateName(draft.name),
    category: draft.category,
    quantity: validateQuantity(draft.quantityText),
    unit: draft.unit,
    expiryDate: draft.expiryDate,
    isPermanent: draft.isPermanent === true,
    barcode: isValidBarcode(draft.barcode) ? draft.barcode : null,
    imageUrl: isSafeImageUrl(draft.imageUrl) ? draft.imageUrl : null,
  };
}

/**
 * Valide un brouillon de liste de courses.
 * @param draft valeurs du formulaire
 * @returns données prêtes pour la base
 */
export function validateShoppingDraft(draft: ShoppingDraft): ShoppingItemInput {
  if (!isCategory(draft.category)) throw new ValidationError('Zone de stockage invalide.');
  if (!isUnit(draft.unit)) throw new ValidationError('Unité invalide.');
  return {
    name: validateName(draft.name),
    quantity: validateQuantity(draft.quantityText),
    unit: draft.unit,
    category: draft.category,
    pantryItemId: null,
  };
}
