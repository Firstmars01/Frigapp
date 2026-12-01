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

/** Temps d'une recette, en minutes (null = inconnu). */
export interface RecipeTimes {
  prep: number | null;
  marinade: number | null;
  cooking: number | null;
  total: number | null;
}

/**
 * Extrait les temps d'une recette (générée, enregistrée ou cuisinée).
 * @param recipe recette
 * @returns temps
 */
export function timesOf(recipe: {
  prepTimeMinutes: number | null;
  marinadeMinutes: number | null;
  cookingMinutes: number | null;
  totalTimeMinutes: number | null;
}): RecipeTimes {
  return { prep: recipe.prepTimeMinutes, marinade: recipe.marinadeMinutes, cooking: recipe.cookingMinutes, total: recipe.totalTimeMinutes };
}

/**
 * Détaille les temps d'une recette (les parties nulles ou absentes sont omises).
 * @param times temps actif, marinade, cuisson et total
 * @returns texte, ex : "Actif 30 min, marinade 12 h, cuisson 4 h, total 16 h 30"
 */
export function formatRecipeTimeline(times: RecipeTimes): string {
  const parts: string[] = [];
  if (times.prep) parts.push(`Actif ${formatDuration(times.prep)}`);
  if (times.marinade) parts.push(`marinade ${formatDuration(times.marinade)}`);
  if (times.cooking) parts.push(`cuisson ${formatDuration(times.cooking)}`);
  if (times.total && times.total > (times.prep ?? 0)) parts.push(`total ${formatDuration(times.total)}`);
  const text = parts.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1);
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
