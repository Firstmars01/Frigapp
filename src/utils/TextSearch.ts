/**
 * Fichier : TextSearch.ts
 * Rôle : comparaison de textes insensible aux accents, aux ligatures et aux majuscules
 * (recherche dans l'inventaire, rattachement des ingrédients aux produits).
 */

// Accents combinants isolés par la décomposition NFD (plage sûre pour le moteur Hermes)
const DIACRITICS = /[\u0300-\u036f]/g;

/**
 * Met un texte sous une forme comparable : sans accents, ligatures dépliées,
 * minuscules, espaces compactés.
 * @param text texte quelconque
 * @returns texte normalisé
 */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(DIACRITICS, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Indique si un nom contient la recherche saisie.
 * @param name nom à tester
 * @param query texte recherché (vide = tout correspond)
 * @returns vrai si le nom correspond
 */
export function matchesSearch(name: string, query: string): boolean {
  const needle = normalizeForSearch(query);
  return needle === '' || normalizeForSearch(name).includes(needle);
}
