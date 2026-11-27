/**
 * Fichier : Categories.ts
 * Rôle : listes de référence partagées (zones de stockage, unités, pas d'incrément, icônes).
 */
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

/** Nom d'icône Ionicons valide (typage strict). */
export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Zones de stockage autorisées (aussi vérifiées par une contrainte CHECK en base). */
export const CATEGORIES = ['Frigo', 'Congélateur', 'Placard', 'Épices & Condiments'] as const;

/** Unités de mesure autorisées. */
export const UNITS = ['unité', 'g', 'kg', 'ml', 'cl', 'L', 'pincée'] as const;

export type Category = (typeof CATEGORIES)[number];
export type Unit = (typeof UNITS)[number];

/** Icône affichée pour chaque zone. */
export const CATEGORY_ICONS: Record<Category, IconName> = {
  Frigo: 'thermometer-outline',
  Congélateur: 'snow-outline',
  Placard: 'file-tray-stacked-outline',
  'Épices & Condiments': 'leaf-outline',
};

/** Pas utilisé par les boutons + / - selon l'unité. */
export const UNIT_STEPS: Record<Unit, number> = {
  unité: 1,
  g: 50,
  kg: 0.25,
  ml: 50,
  cl: 10,
  L: 0.25,
  pincée: 1,
};

/** Quantité proposée par défaut lors d'un ajout à la liste de courses. */
export const UNIT_DEFAULT_QUANTITY: Record<Unit, number> = {
  unité: 1,
  g: 500,
  kg: 1,
  ml: 500,
  cl: 50,
  L: 1,
  pincée: 1,
};
