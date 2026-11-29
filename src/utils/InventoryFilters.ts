/**
 * Fichier : InventoryFilters.ts
 * Rôle : filtres de l'écran Inventaire (Tous, Urgents, une zone) et recherche par nom.
 */
import type { Category } from '@/constants/Categories';
import type { PantryItem } from '@/types/Pantry';
import { isUrgent } from '@/utils/ExpiryStatus';
import { matchesSearch, normalizeForSearch } from '@/utils/TextSearch';

export type InventoryFilter = 'Tous' | 'Urgents' | Category;

/**
 * Applique le filtre de zone, ou la recherche si un texte est saisi
 * (la recherche parcourt toutes les zones).
 * @param items articles
 * @param filter filtre choisi
 * @param query texte recherché (facultatif)
 * @returns articles correspondants
 */
export function filterItems(items: PantryItem[], filter: InventoryFilter, query = ''): PantryItem[] {
  if (normalizeForSearch(query) !== '') return items.filter((item) => matchesSearch(item.name, query));
  if (filter === 'Tous') return items;
  if (filter === 'Urgents') return items.filter(isUrgent);
  return items.filter((item) => item.category === filter);
}
