/**
 * Fichier : TitleMatching.ts
 * Rôle : détection des titres de recette en double, sans tenir compte des accents,
 * des ligatures (œ, æ), des majuscules ni des espaces.
 */
import { normalizeForSearch } from '@/utils/TextSearch';

/** Titre existant et identifiant de sa recette. */
export interface TitleEntry {
  id: number;
  title: string;
}

/**
 * Indique si un titre est déjà utilisé par une autre recette.
 * @param existing titres déjà enregistrés
 * @param title titre à vérifier
 * @param excludeId recette à ignorer (celle en cours de modification)
 * @returns vrai si doublon
 */
export function hasSameTitle(existing: TitleEntry[], title: string, excludeId: number | null = null): boolean {
  const wanted = normalizeForSearch(title);
  return existing.some((entry) => entry.id !== excludeId && normalizeForSearch(entry.title) === wanted);
}
