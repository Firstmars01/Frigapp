/**
 * Fichier : Format.ts
 * Rôle : formatage pour l'affichage (quantités en virgule française, pluriels, état du stock).
 */
import type { PantryItem } from '@/types/Pantry';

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
 * Décrit le stock d'un produit (zone et quantité restante).
 * @param item produit
 * @returns texte, ex : "Frigo - 500 g", "Placard - permanent" ou "Frigo - épuisé"
 */
export function describeStock(item: Pick<PantryItem, 'category' | 'quantity' | 'unit' | 'isPermanent'>): string {
  if (item.isPermanent) return `${item.category} - permanent`;
  if (item.quantity <= 0) return `${item.category} - épuisé`;
  return `${item.category} - ${formatQuantity(item.quantity)} ${item.unit}`;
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
