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
 * Formate une durée en minutes.
 * @param minutes durée
 * @returns texte, ex : "45 min", "2 h", "24 h 20"
 */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, '0')}`;
}

/**
 * Formate les temps d'une recette : temps actif, et temps total s'il est plus long (marinade, repos).
 * @param prepMinutes temps actif
 * @param totalMinutes temps total
 * @returns texte, ex : "20 min actif, 24 h 20 au total", ou "" si inconnu
 */
export function formatRecipeTimes(prepMinutes: number | null, totalMinutes: number | null): string {
  if (!prepMinutes) return totalMinutes ? `${formatDuration(totalMinutes)} au total` : '';
  if (!totalMinutes || totalMinutes <= prepMinutes) return formatDuration(prepMinutes);
  return `${formatDuration(prepMinutes)} actif, ${formatDuration(totalMinutes)} au total`;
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
