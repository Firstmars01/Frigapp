/**
 * Fichier : Shopping.ts
 * Rôle : types de la liste de courses.
 */
import type { Category, Unit } from '@/constants/Categories';

/** Ligne de la liste de courses. */
export interface ShoppingItem {
  id: number;
  name: string;
  quantity: number;
  unit: Unit;
  category: Category;
  isChecked: boolean;
  pantryItemId: number | null;
  createdAt: string;
}

/** Données validées prêtes à être écrites en base. */
export type ShoppingItemInput = Omit<ShoppingItem, 'id' | 'createdAt' | 'isChecked'>;

/** Valeurs brutes du formulaire d'ajout. */
export interface ShoppingDraft {
  name: string;
  quantityText: string;
  unit: Unit;
  category: Category;
}
