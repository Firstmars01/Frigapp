/**
 * Fichier : WidgetSummary.ts
 * Rôle : contenu du widget d'écran d'accueil : nombre de produits à surveiller (périmés ou
 * périmant dans 3 jours) et les 3 plus urgents avec leur échéance.
 */
import type { PantryItem } from '@/types/Pantry';
import { parseIsoDate } from '@/utils/DateUtils';

// Même règle que le filtre "Urgents" de l'inventaire
const URGENT_DAYS = 3;
const MAX_LINES = 3;
const MS_PER_DAY = 86_400_000;

/** Contenu affiché par le widget. */
export interface WidgetSummary {
  count: number;
  lines: { name: string; label: string }[];
}

/**
 * Libellé de l'échéance.
 * @param days jours restants (négatif = périmé)
 * @returns texte court
 */
function dueLabel(days: number): string {
  if (days < 0) return 'Périmé';
  if (days === 0) return "Aujourd'hui";
  if (days === 1) return 'Demain';
  return `J-${days}`;
}

/**
 * Calcule le contenu du widget.
 * @param items produits de l'inventaire
 * @param today date du jour
 * @returns nombre de produits à surveiller et lignes à afficher
 */
export function buildWidgetSummary(items: PantryItem[], today: Date = new Date()): WidgetSummary {
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const urgent = items
    .filter((item) => !item.isPermanent && item.quantity > 0)
    .map((item) => {
      const expiry = parseIsoDate(item.expiryDate);
      return expiry ? { name: item.name, days: Math.round((expiry.getTime() - startOfDay) / MS_PER_DAY) } : null;
    })
    .filter((entry): entry is { name: string; days: number } => entry !== null && entry.days <= URGENT_DAYS)
    .sort((a, b) => a.days - b.days);
  return {
    count: urgent.length,
    lines: urgent.slice(0, MAX_LINES).map((entry) => ({ name: entry.name, label: dueLabel(entry.days) })),
  };
}
