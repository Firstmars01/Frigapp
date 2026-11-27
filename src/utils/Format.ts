/**
 * Fichier : Format.ts
 * Rôle : formatage des nombres pour l'affichage (virgule française, décimales inutiles retirées).
 */

/**
 * Formate une quantité pour l'affichage.
 * @param value quantité
 * @returns texte, ex : "1,5" ou "3"
 */
export function formatQuantity(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
}

/**
 * Formate un pluriel simple.
 * @param count nombre
 * @param singular forme au singulier
 * @param plural forme au pluriel
 * @returns texte, ex : "3 articles"
 */
export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count > 1 ? plural : singular}`;
}
