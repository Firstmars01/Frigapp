/**
 * Fichier : DateUtils.ts
 * Rôle : manipulation des dates au format ISO "YYYY-MM-DD" en heure locale.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/**
 * Complète un nombre sur deux chiffres.
 * @param value nombre à formater
 * @returns chaîne de deux caractères
 */
function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Convertit une date en chaîne ISO locale.
 * @param date date à convertir
 * @returns chaîne "YYYY-MM-DD"
 */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Lit une date ISO stricte et vérifie qu'elle existe (ex : refuse le 31/02).
 * @param value chaîne à lire
 * @returns date locale à minuit, ou null si invalide
 */
export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

/**
 * Renvoie la date du jour à minuit (heure locale).
 * @returns date du jour
 */
export function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Calcule le nombre de jours entre aujourd'hui et une date ISO.
 * @param iso date cible
 * @returns nombre de jours (négatif si passé), ou null si pas de date
 */
export function daysUntil(iso: string | null): number | null {
  const target = parseIsoDate(iso);
  if (!target) return null;
  return Math.round((target.getTime() - startOfToday().getTime()) / MS_PER_DAY);
}

/**
 * Ajoute un nombre de jours à une date.
 * @param date date de départ
 * @param days nombre de jours (peut être négatif)
 * @returns nouvelle date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Formate une date ISO en "JJ/MM/AAAA".
 * @param iso date ISO
 * @returns date lisible, ou chaîne vide
 */
export function formatDateFr(iso: string | null): string {
  const date = parseIsoDate(iso);
  return date ? `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}` : '';
}

/**
 * Formate un horodatage complet (ex : date de création) en "JJ/MM/AAAA", heure locale.
 * @param timestamp horodatage ISO 8601
 * @returns date lisible, ou chaîne vide si illisible
 */
export function formatShortDate(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/**
 * Horodatage courant complet.
 * @returns chaîne ISO 8601
 */
export function nowIso(): string {
  return new Date().toISOString();
}
