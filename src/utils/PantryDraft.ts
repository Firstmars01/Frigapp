/**
 * Fichier : PantryDraft.ts
 * Rôle : création de brouillons de formulaire (vide, pré-rempli, ou depuis un article existant).
 */
import type { PantryItem, PantryItemDraft } from '@/types/Pantry';
import { formatQuantity } from '@/utils/Format';

/**
 * Crée un brouillon avec des valeurs par défaut.
 * @param overrides champs à pré-remplir
 * @returns brouillon complet
 */
export function emptyDraft(overrides: Partial<PantryItemDraft> = {}): PantryItemDraft {
  return {
    name: '',
    category: 'Frigo',
    // Vide par défaut : la saisie remplace directement (vide = 1 à l'enregistrement)
    quantityText: '',
    unit: 'unité',
    expiryDate: null,
    isPermanent: false,
    barcode: null,
    imageUrl: null,
    ...overrides,
  };
}

/**
 * Crée un brouillon à partir d'un article existant (édition).
 * @param item article
 * @returns brouillon pré-rempli
 */
export function draftFromItem(item: PantryItem): PantryItemDraft {
  return {
    name: item.name,
    category: item.category,
    quantityText: formatQuantity(item.quantity).replace(',', '.'),
    unit: item.unit,
    expiryDate: item.expiryDate,
    isPermanent: item.isPermanent,
    barcode: item.barcode,
    imageUrl: item.imageUrl,
  };
}
