/**
 * Fichier : UnitConversion.ts
 * Rôle : normalisation des unités renvoyées par l'IA et conversion entre unités compatibles
 * (masses g/kg, volumes ml/cl/L).
 */
import type { Unit } from '@/constants/Categories';
import { roundQuantity } from '@/utils/Sanitize';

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
 * Convertit une quantité d'une unité vers une autre si elles sont compatibles.
 * @param quantity quantité source
 * @param fromRaw unité source (texte libre)
 * @param to unité cible
 * @returns quantité convertie, ou null si incompatible
 */
export function convertQuantity(quantity: number, fromRaw: string, to: Unit): number | null {
  const from = normalizeUnit(fromRaw);
  if (!from) return null;
  if (from === to) return quantity;
  for (const family of [MASS, VOLUME]) {
    const fromFactor = family[from];
    const toFactor = family[to];
    if (fromFactor !== undefined && toFactor !== undefined) {
      return roundQuantity((quantity * fromFactor) / toFactor);
    }
  }
  return null;
}
