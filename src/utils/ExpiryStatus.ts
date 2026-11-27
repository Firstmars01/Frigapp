/**
 * Fichier : ExpiryStatus.ts
 * Rôle : calcule le statut de péremption d'un article (couleur du badge, filtre "Urgents").
 */
import type { PantryItem } from '@/types/Pantry';
import { daysUntil } from '@/utils/DateUtils';

/** Niveau de péremption : rouge, orange, vert ou grisé. */
export type ExpiryLevel = 'danger' | 'warning' | 'fresh' | 'empty';

export interface ExpiryStatus {
  level: ExpiryLevel;
  label: string;
}

type ExpiryFields = Pick<PantryItem, 'expiryDate' | 'isPermanent' | 'quantity'>;

/**
 * Détermine le badge à afficher.
 * Rouge : périmé, aujourd'hui ou demain. Orange : 2 à 4 jours. Vert : plus de 4 jours,
 * sans date ou permanent. Grisé : stock épuisé (à racheter).
 * @param item champs utiles de l'article
 * @returns niveau et libellé
 */
export function getExpiryStatus(item: ExpiryFields): ExpiryStatus {
  if (item.isPermanent) return { level: 'fresh', label: 'Permanent' };
  if (item.quantity <= 0) return { level: 'empty', label: 'À racheter' };
  const days = daysUntil(item.expiryDate);
  if (days === null) return { level: 'fresh', label: 'Sans date' };
  if (days < 0) return { level: 'danger', label: 'Périmé' };
  if (days === 0) return { level: 'danger', label: "Aujourd'hui" };
  if (days === 1) return { level: 'danger', label: 'Demain' };
  if (days <= 4) return { level: 'warning', label: `J-${days}` };
  return { level: 'fresh', label: `J-${days}` };
}

/**
 * Indique si un article doit apparaître dans le filtre "Urgents (J-3)".
 * @param item article
 * @returns vrai si en stock, non permanent et périme dans 3 jours ou moins
 */
export function isUrgent(item: ExpiryFields): boolean {
  if (item.isPermanent || item.quantity <= 0) return false;
  const days = daysUntil(item.expiryDate);
  return days !== null && days <= 3;
}
