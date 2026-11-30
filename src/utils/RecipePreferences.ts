/**
 * Fichier : RecipePreferences.ts
 * Rôle : lecture et écriture sûres des réglages de recettes (ustensiles cochés, nombre de
 * personnes par défaut) : toute valeur inconnue ou corrompue est ignorée.
 */
import { UTENSILS, type Utensil } from '@/constants/RecipeOptions';
import { clampServings } from '@/utils/RecipeScaling';

/**
 * Lit la liste des ustensiles cochés.
 * @param json valeur enregistrée
 * @returns ustensiles connus, sans doublon (vide si absent ou corrompu)
 */
export function parseUtensils(json: string | null): Utensil[] {
  if (!json) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const known = new Set<string>(UTENSILS);
  return [...new Set(raw.filter((value): value is Utensil => typeof value === 'string' && known.has(value)))];
}

/**
 * Prépare la liste des ustensiles pour la base.
 * @param utensils ustensiles cochés
 * @returns texte JSON
 */
export function serializeUtensils(utensils: Utensil[]): string {
  return JSON.stringify(utensils);
}

/**
 * Lit le nombre de personnes par défaut.
 * @param value valeur enregistrée
 * @returns nombre de personnes entre 1 et 12 (2 si absent)
 */
export function parseServingsSetting(value: string | null): number {
  return clampServings(value === null ? undefined : Number(value));
}
