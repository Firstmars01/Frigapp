/**
 * Fichier : Fixtures.ts
 * Rôle : fabrique d'articles d'inventaire partagée par les tests.
 */
import type { PantryItem } from '@/types/Pantry';

/**
 * Crée un article de test avec des valeurs par défaut.
 * @param overrides champs à imposer
 * @returns article
 */
export function makeItem(overrides: Partial<PantryItem> & Pick<PantryItem, 'id' | 'name'>): PantryItem {
  return {
    category: 'Frigo',
    quantity: 1,
    unit: 'unité',
    expiryDate: null,
    isPermanent: false,
    barcode: null,
    imageUrl: null,
    createdAt: '',
    ...overrides,
  };
}
