/**
 * Fichier : Sanitize.ts
 * Rôle : nettoyage et validation de toutes les entrées externes
 * (formulaires, codes-barres, réponses d'API, fichiers importés).
 */
import { CATEGORIES, UNITS, type Category, type Unit } from '@/constants/Categories';
import { LIMITS } from '@/constants/Config';

// Caractères de contrôle invisibles (retours chariot, tabulations, etc.)
const CONTROL_CHARS = /[\u0000-\u001F\u007F-\u009F]/g;
const BARCODE = /^\d{8,14}$/;
const OFF_IMAGE_URL = /^https:\/\/([a-z0-9-]+\.)*openfoodfacts\.(org|net)\/[^\s"'<>]+$/i;
const MODEL_NAME = /^[a-z0-9][a-z0-9.\-]{0,79}$/;

/**
 * Nettoie un texte : supprime les caractères de contrôle, compacte les espaces, tronque.
 * @param value valeur quelconque
 * @param maxLength longueur maximale
 * @returns texte nettoyé (vide si la valeur n'est pas une chaîne)
 */
export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/**
 * Arrondit une quantité à 3 décimales pour éviter les erreurs de flottants.
 * @param value quantité
 * @returns quantité arrondie
 */
export function roundQuantity(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Lit une quantité (nombre ou texte avec virgule) et vérifie ses bornes.
 * @param value valeur saisie
 * @returns quantité valide (0 à LIMITS.quantityMax), ou null
 */
export function parseQuantity(value: unknown): number | null {
  let parsed: number;
  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string' && value.trim() !== '') {
    parsed = Number(value.replace(',', '.').trim());
  } else {
    return null;
  }
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > LIMITS.quantityMax) return null;
  return roundQuantity(parsed);
}

/**
 * Vérifie le format d'un code-barres EAN/UPC (8 à 14 chiffres).
 * @param value valeur à tester
 * @returns vrai si valide
 */
export function isValidBarcode(value: unknown): value is string {
  return typeof value === 'string' && BARCODE.test(value);
}

/**
 * Autorise uniquement les images HTTPS hébergées par Open Food Facts.
 * @param value URL à tester
 * @returns vrai si l'URL est sûre
 */
export function isSafeImageUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 500 && OFF_IMAGE_URL.test(value);
}

/**
 * Vérifie qu'un nom de modèle IA ne contient que des caractères sûrs pour une URL.
 * @param value nom à tester
 * @returns vrai si valide
 */
export function isValidModelName(value: unknown): value is string {
  return typeof value === 'string' && MODEL_NAME.test(value);
}

/**
 * Vérifie qu'une valeur est une zone de stockage connue.
 * @param value valeur à tester
 * @returns vrai si catégorie valide
 */
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && (CATEGORIES as readonly string[]).includes(value);
}

/**
 * Vérifie qu'une valeur est une unité connue.
 * @param value valeur à tester
 * @returns vrai si unité valide
 */
export function isUnit(value: unknown): value is Unit {
  return typeof value === 'string' && (UNITS as readonly string[]).includes(value);
}
