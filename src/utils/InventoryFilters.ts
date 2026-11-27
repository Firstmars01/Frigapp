/**
 * Fichier : InventoryFilters.ts
 * Rôle : filtres de l'écran Inventaire (Tous, Urgents, ou une zone).
 */
import type { Category } from '@/constants/Categories';
import type { PantryItem } from '@/types/Pantry';
import { isUrgent } from '@/utils/ExpiryStatus';

export type InventoryFilter = 'Tous' | 'Urgents' | Category;

/**
 * Applique un filtre à la liste d'articles.
 * @param items articles
 * @param filter filtre choisi
 * @returns articles correspondants
 */
export function filterItems(items: PantryItem[], filter: InventoryFilter): PantryItem[] {
  if (filter === 'Tous') return items;
  if (filter === 'Urgents') return items.filter(isUrgent);
  return items.filter((item) => item.category === filter);
}
