/**
 * Fichier : BackupMerge.ts
 * Rôle : conversion des entrées d'un fichier importé en données validées, et fusion
 * sans doublon (un élément déjà présent n'est pas réimporté).
 */
import { LIMITS } from '@/constants/Config';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeRepository from '@/database/RecipeRepository';
import * as ShoppingRepository from '@/database/ShoppingRepository';
import type { PantryItemInput } from '@/types/Pantry';
import { parseIsoDate } from '@/utils/DateUtils';
import { clampServings } from '@/utils/RecipeScaling';
import { isCategory, isSafeImageUrl, isValidBarcode, parseQuantity, sanitizeText } from '@/utils/Sanitize';
import { normalizeUnit } from '@/utils/UnitConversion';
import type { BackupPantryEntry, BackupRecipeEntry, BackupShoppingEntry } from '@/services/backup/BackupSchema';

/** Compteurs de l'import. */
export interface ImportSummary {
  pantryAdded: number;
  recipesAdded: number;
  shoppingAdded: number;
  ignored: number;
}

/**
 * Convertit une entrée d'inventaire importée en données sûres.
 * @param entry entrée brute validée par le schéma
 * @returns données prêtes, ou null si invalide
 */
function toPantryInput(entry: BackupPantryEntry): PantryItemInput | null {
  const name = sanitizeText(entry.name, LIMITS.nameMax);
  const quantity = parseQuantity(entry.quantity);
  const unit = normalizeUnit(entry.unit);
  if (!name || quantity === null || !unit || !isCategory(entry.category)) return null;
  const expiry = entry.expiry_date ?? null;
  return {
    name,
    category: entry.category,
    quantity,
    unit,
    expiryDate: parseIsoDate(expiry) ? expiry : null,
    isPermanent: entry.is_permanent === 1 || entry.is_permanent === true,
    barcode: isValidBarcode(entry.barcode) ? entry.barcode : null,
    imageUrl: isSafeImageUrl(entry.image_url) ? entry.image_url : null,
  };
}

/**
 * Fusionne les articles d'inventaire.
 * @param entries entrées importées
 * @param summary compteurs mis à jour
 */
export async function mergePantry(entries: BackupPantryEntry[], summary: ImportSummary): Promise<void> {
  for (const entry of entries) {
    const input = toPantryInput(entry);
    if (!input || (await PantryRepository.existsDuplicate(input.name, input.category, input.expiryDate))) {
      summary.ignored++;
      continue;
    }
    await PantryRepository.insert(input);
    summary.pantryAdded++;
  }
}

/**
 * Garde une durée importée si elle est plausible.
 * @param value valeur du fichier
 * @param max durée maximale en minutes
 * @returns minutes arrondies, ou null
 */
function validMinutes(value: number | null | undefined, max: number): number | null {
  return typeof value === 'number' && value > 0 && value <= max ? Math.round(value) : null;
}

/**
 * Fusionne les recettes favorites (ajout uniquement si le titre n'existe pas).
 * @param entries entrées importées
 * @param summary compteurs mis à jour
 */
export async function mergeRecipes(entries: BackupRecipeEntry[], summary: ImportSummary): Promise<void> {
  for (const entry of entries) {
    const title = sanitizeText(entry.title, LIMITS.recipeTitleMax);
    const steps = entry.steps.map((s) => sanitizeText(s, LIMITS.stepMax)).filter(Boolean);
    if (!title || steps.length === 0 || (await RecipeRepository.existsByTitle(title))) {
      summary.ignored++;
      continue;
    }
    await RecipeRepository.insert({
      title,
      servings: clampServings(entry.servings),
      prepTimeMinutes: validMinutes(entry.prep_time_minutes, LIMITS.prepTimeMaxMinutes),
      marinadeMinutes: validMinutes(entry.marinade_minutes, LIMITS.marinadeMaxMinutes),
      cookingMinutes: validMinutes(entry.cooking_minutes, LIMITS.cookingMaxMinutes),
      totalTimeMinutes: validMinutes(entry.total_time_minutes, LIMITS.totalTimeMaxMinutes),
      // Les identifiants d'articles d'un autre téléphone ne sont pas réutilisés
      ingredients: entry.ingredients.map((i) => ({
        itemId: null,
        name: sanitizeText(i.name, LIMITS.nameMax),
        quantityUsed: parseQuantity(i.quantity_used) ?? 0,
        unit: sanitizeText(i.unit, 20),
      })),
      steps,
    });
    summary.recipesAdded++;
  }
}

/**
 * Fusionne la liste de courses (ajout si aucune ligne non cochée du même nom).
 * @param entries entrées importées
 * @param summary compteurs mis à jour
 */
export async function mergeShopping(entries: BackupShoppingEntry[], summary: ImportSummary): Promise<void> {
  for (const entry of entries) {
    const name = sanitizeText(entry.name, LIMITS.nameMax);
    const quantity = parseQuantity(entry.quantity);
    const unit = normalizeUnit(entry.unit);
    if (!name || quantity === null || !unit || !isCategory(entry.category) || (await ShoppingRepository.existsPendingByName(name))) {
      summary.ignored++;
      continue;
    }
    await ShoppingRepository.insert({ name, quantity, unit, category: entry.category, pantryItemId: null });
    summary.shoppingAdded++;
  }
}
