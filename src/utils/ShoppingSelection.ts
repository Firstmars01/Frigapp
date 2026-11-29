/**
 * Fichier : ShoppingSelection.ts
 * Rôle : ajout aux courses de produits déjà connus de l'inventaire : liste proposée (sans ceux
 * déjà à acheter, épuisés en premier), quantité proposée et validation des quantités choisies.
 */
import { LIMITS } from '@/constants/Config';
import { UNIT_DEFAULT_QUANTITY } from '@/constants/Categories';
import type { PantryItem } from '@/types/Pantry';
import type { ShoppingItem, ShoppingItemInput } from '@/types/Shopping';
import { ValidationError } from '@/utils/Errors';
import { parseQuantity, sanitizeText } from '@/utils/Sanitize';
import { normalizeForSearch } from '@/utils/TextSearch';
import { normalizeUnit } from '@/utils/UnitConversion';

/** Produit coché dans la fenêtre, avec la quantité à acheter. */
export interface ShoppingSelection {
  item: PantryItem;
  quantityText: string;
  unit: string;
}

/**
 * Indique si un produit est épuisé (hors articles permanents).
 * @param item produit
 * @returns vrai si à racheter
 */
function isDepleted(item: PantryItem): boolean {
  return !item.isPermanent && item.quantity <= 0;
}

/**
 * Liste les produits proposables : ceux déjà à acheter (lien ou même nom) sont cachés,
 * les épuisés viennent en premier, puis ordre alphabétique sans accents.
 * @param items produits de l'inventaire
 * @param shopping lignes actuelles de la liste de courses
 * @returns produits triés
 */
export function listPantryForShopping(items: PantryItem[], shopping: ShoppingItem[]): PantryItem[] {
  const pending = shopping.filter((line) => !line.isChecked);
  const pendingIds = new Set(pending.map((line) => line.pantryItemId).filter((id): id is number => id !== null));
  const pendingNames = new Set(pending.map((line) => normalizeForSearch(line.name)));
  return items
    .filter((item) => !pendingIds.has(item.id) && !pendingNames.has(normalizeForSearch(item.name)))
    .sort((a, b) => {
      const depletedOrder = Number(isDepleted(b)) - Number(isDepleted(a));
      if (depletedOrder !== 0) return depletedOrder;
      return normalizeForSearch(a.name).localeCompare(normalizeForSearch(b.name), 'fr');
    });
}

/**
 * Prépare la sélection d'un produit avec la quantité habituelle de son unité.
 * @param item produit coché
 * @returns sélection pré-remplie
 */
export function defaultSelection(item: PantryItem): ShoppingSelection {
  return { item, quantityText: String(UNIT_DEFAULT_QUANTITY[item.unit]).replace('.', ','), unit: item.unit };
}

/**
 * Valide les quantités choisies et prépare les lignes de courses (reliées aux produits).
 * @param selections produits cochés
 * @returns lignes prêtes pour la base
 * @throws ValidationError en nommant le produit concerné
 */
export function buildShoppingInputs(selections: ShoppingSelection[]): ShoppingItemInput[] {
  return selections.map(({ item, quantityText, unit: rawUnit }) => {
    const name = sanitizeText(item.name, LIMITS.nameMax);
    const unit = normalizeUnit(rawUnit);
    if (!unit) throw new ValidationError(`Unité inconnue pour « ${name} ».`);
    const quantity = quantityText.trim() === '' ? UNIT_DEFAULT_QUANTITY[unit] : parseQuantity(quantityText);
    if (quantity === null || quantity <= 0) throw new ValidationError(`Quantité invalide pour « ${name} ».`);
    return { name, quantity, unit, category: item.category, pantryItemId: item.id };
  });
}
