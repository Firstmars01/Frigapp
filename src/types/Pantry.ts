/**
 * Fichier : Pantry.ts
 * Rôle : types de l'inventaire (article stocké, données d'insertion, brouillon de formulaire).
 */
import type { Category, Unit } from '@/constants/Categories';

export type { Category, Unit };

/** Article tel que lu depuis la base. */
export interface PantryItem {
  id: number;
  name: string;
  category: Category;
  quantity: number;
  unit: Unit;
  expiryDate: string | null;
  isPermanent: boolean;
  barcode: string | null;
  imageUrl: string | null;
  createdAt: string;
}

/** Données validées prêtes à être écrites en base. */
export type PantryItemInput = Omit<PantryItem, 'id' | 'createdAt'>;

/** Valeurs brutes saisies dans un formulaire (validées ensuite par le service). */
export interface PantryItemDraft {
  name: string;
  category: Category;
  quantityText: string;
  unit: Unit;
  expiryDate: string | null;
  isPermanent: boolean;
  barcode: string | null;
  imageUrl: string | null;
}

/** Article détecté par l'IA sur une photo. */
export interface DetectedItem {
  name: string;
  category: Category;
  quantity: number;
  unit: Unit;
}
