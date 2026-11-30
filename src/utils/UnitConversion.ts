/**
 * Fichier : UnitConversion.ts
 * Rôle : normalisation des unités renvoyées par l'IA et conversion entre unités compatibles
 * (masses g/kg, volumes ml/cl/L, cuillères des recettes vers grammes ou volume).
 */
import type { Unit } from '@/constants/Categories';
import { UNITS } from '@/constants/Categories';
import { roundQuantity } from '@/utils/Sanitize';
import { normalizeForSearch } from '@/utils/TextSearch';

// Synonymes acceptés pour chaque unité (comparaison en minuscules)
const UNIT_ALIASES: Record<string, Unit> = {
  'unité': 'unité', unite: 'unité', 'unités': 'unité', unites: 'unité', u: 'unité',
  'pièce': 'unité', piece: 'unité', 'pièces': 'unité', pieces: 'unité', pcs: 'unité',
  g: 'g', gr: 'g', gramme: 'g', grammes: 'g',
  kg: 'kg', kilo: 'kg', kilos: 'kg', kilogramme: 'kg', kilogrammes: 'kg',
  ml: 'ml', millilitre: 'ml', millilitres: 'ml',
  cl: 'cl', centilitre: 'cl', centilitres: 'cl',
  l: 'L', litre: 'L', litres: 'L',
  'pincée': 'pincée', pincee: 'pincée', 'pincées': 'pincée', pincees: 'pincée',
};

/** Cuillères : unités de recette uniquement (l'inventaire reste en g, ml...). */
export const SPOON_UNITS = ['c. à c.', 'c. à s.'] as const;
export type SpoonUnit = (typeof SPOON_UNITS)[number];
export type RecipeUnit = Unit | SpoonUnit;
export const RECIPE_UNITS: readonly RecipeUnit[] = [...UNITS, ...SPOON_UNITS];

// Écritures des cuillères, comparées sans accents, espaces ni points (ex : "c. à s." -> "cas")
const SPOON_ALIASES: Record<string, SpoonUnit> = {
  cac: 'c. à c.', cc: 'c. à c.', cuillereacafe: 'c. à c.', cuilleresacafe: 'c. à c.', cuilacafe: 'c. à c.', tsp: 'c. à c.',
  cas: 'c. à s.', cs: 'c. à s.', cuillereasoupe: 'c. à s.', cuilleresasoupe: 'c. à s.', cuilasoupe: 'c. à s.', tbsp: 'c. à s.',
};

// Équivalences d'une cuillère rase : épices en grammes, liquides en millilitres
const SPOON_GRAMS: Record<SpoonUnit, number> = { 'c. à c.': 2, 'c. à s.': 6 };
const SPOON_MILLILITERS: Record<SpoonUnit, number> = { 'c. à c.': 5, 'c. à s.': 15 };

// Facteurs vers l'unité de base de chaque famille
const MASS: Partial<Record<Unit, number>> = { g: 1, kg: 1000 };
const VOLUME: Partial<Record<Unit, number>> = { ml: 1, cl: 10, L: 1000 };

/**
 * Convertit une unité libre (ex : "Grammes") en unité connue.
 * @param raw texte de l'unité
 * @returns unité normalisée, ou null si inconnue
 */
export function normalizeUnit(raw: unknown): Unit | null {
  if (typeof raw !== 'string') return null;
  return UNIT_ALIASES[raw.trim().toLowerCase()] ?? null;
}

/**
 * Convertit une unité de recette libre en unité connue (unités d'inventaire et cuillères).
 * @param raw texte de l'unité
 * @returns unité normalisée, ou null si inconnue
 */
export function normalizeRecipeUnit(raw: unknown): RecipeUnit | null {
  const unit = normalizeUnit(raw);
  if (unit || typeof raw !== 'string') return unit;
  return SPOON_ALIASES[normalizeForSearch(raw).replace(/[\s.]/g, '')] ?? null;
}

/**
 * Indique si une unité est une cuillère.
 * @param unit unité normalisée
 * @returns vrai pour c. à c. et c. à s.
 */
function isSpoon(unit: RecipeUnit): unit is SpoonUnit {
  return (SPOON_UNITS as readonly string[]).includes(unit);
}

/**
 * Convertit une quantité d'une unité vers une autre si elles sont compatibles.
 * @param quantity quantité source
 * @param fromRaw unité source (texte libre)
 * @param to unité cible
 * @returns quantité convertie, ou null si incompatible
 */
export function convertQuantity(quantity: number, fromRaw: string, to: Unit): number | null {
  const from = normalizeRecipeUnit(fromRaw);
  if (!from) return null;
  if (from === to) return quantity;
  if (isSpoon(from)) {
    const massFactor = MASS[to];
    if (massFactor !== undefined) return roundQuantity((quantity * SPOON_GRAMS[from]) / massFactor);
    const volumeFactor = VOLUME[to];
    if (volumeFactor !== undefined) return roundQuantity((quantity * SPOON_MILLILITERS[from]) / volumeFactor);
    return null;
  }
  for (const family of [MASS, VOLUME]) {
    const fromFactor = family[from];
    const toFactor = family[to];
    if (fromFactor !== undefined && toFactor !== undefined) {
      return roundQuantity((quantity * fromFactor) / toFactor);
    }
  }
  return null;
}
