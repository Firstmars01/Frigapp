/**
 * Fichier : CookPlan.ts
 * Rôle : préparation et calcul de la déduction du stock après avoir cuisiné
 * (logique pure, sans accès à la base : testable et partagée par les deux modes).
 */
import type { PantryItem } from '@/types/Pantry';
import type { RecipeIngredient } from '@/types/Recipe';
import { findPantryMatch } from '@/utils/IngredientMatching';
import { parseQuantity, roundQuantity } from '@/utils/Sanitize';
import { convertQuantity } from '@/utils/UnitConversion';

/** Ligne modifiable de la fenêtre "Cuisiné (ajuster)". */
export interface CookLine {
  key: string;
  name: string;
  quantityText: string;
  unit: string;
  itemId: number | null;
}

/** Nouvelle quantité d'un produit après cuisson. */
export interface StockUpdate {
  item: PantryItem;
  remaining: number;
}

/** Résultat du calcul : mises à jour et ingrédients non déduits. */
export interface DeductionPlan {
  updates: StockUpdate[];
  unlinked: string[];
  incompatible: string[];
  invalid: string[];
  emptied: string[];
}

// Reste jugé négligeable : 25 % ou moins de la quantité utilisée (100 g, 80 g utilisés -> tout)
const LEFTOVER_RATIO = 0.25;
// Unités comptées à la pièce : jamais arrondies à zéro
const COUNTED_UNITS: ReadonlySet<string> = new Set(['unité', 'pincée']);

let keyCounter = 0;

/**
 * Génère une clé unique pour une ligne d'affichage.
 * @returns clé
 */
export function nextLineKey(): string {
  keyCounter += 1;
  return `line-${keyCounter}`;
}

/**
 * Écrit une quantité pour un champ de saisie (virgule française, sans perte de précision).
 * @param value quantité
 * @returns texte, ex : "0,25"
 */
function toQuantityText(value: number): string {
  return String(roundQuantity(value)).replace('.', ',');
}

/**
 * Transforme les ingrédients d'une recette en lignes reliées aux produits de l'inventaire.
 * @param ingredients ingrédients de la recette
 * @param items produits de l'inventaire
 * @returns lignes de cuisson
 */
export function buildCookLines(ingredients: RecipeIngredient[], items: PantryItem[]): CookLine[] {
  return ingredients.map((ingredient) => ({
    key: nextLineKey(),
    name: ingredient.name,
    quantityText: toQuantityText(ingredient.quantityUsed),
    unit: ingredient.unit,
    itemId: findPantryMatch(ingredient, items)?.id ?? null,
  }));
}

/**
 * Calcule les nouvelles quantités du stock.
 * Lignes sans quantité ignorées, quantités illisibles signalées, produits permanents jamais déduits,
 * plusieurs lignes sur un même produit additionnées, jamais sous zéro, petit reste vidé.
 * @param lines lignes de cuisson
 * @param items produits de l'inventaire
 * @returns plan de déduction
 */
export function computeDeductions(lines: CookLine[], items: PantryItem[]): DeductionPlan {
  const plan: DeductionPlan = { updates: [], unlinked: [], incompatible: [], invalid: [], emptied: [] };
  const usedById = new Map<number, number>();
  const itemsById = new Map(items.map((item) => [item.id, item]));

  for (const line of lines) {
    // Vide = volontairement non déduit ; illisible = signalé à l'utilisateur
    if (line.quantityText.trim() === '') continue;
    const quantity = parseQuantity(line.quantityText);
    if (quantity === null) {
      plan.invalid.push(line.name);
      continue;
    }
    if (quantity === 0) continue;
    const item = line.itemId === null ? undefined : itemsById.get(line.itemId);
    if (!item) {
      plan.unlinked.push(line.name);
      continue;
    }
    if (item.isPermanent) continue;
    const used = convertQuantity(quantity, line.unit, item.unit);
    if (used === null) {
      plan.incompatible.push(line.name);
      continue;
    }
    usedById.set(item.id, (usedById.get(item.id) ?? 0) + used);
  }

  for (const [id, used] of usedById) {
    const item = itemsById.get(id);
    if (!item) continue;
    let remaining = Math.max(0, roundQuantity(item.quantity - used));
    if (remaining > 0 && remaining <= used * LEFTOVER_RATIO && !COUNTED_UNITS.has(item.unit)) {
      remaining = 0;
      plan.emptied.push(item.name);
    }
    plan.updates.push({ item, remaining });
  }
  return plan;
}
