/**
 * Fichier : UndoPlan.ts
 * Rôle : annulation de la dernière cuisson : mémorisation de ce qui a été retiré du stock,
 * relecture sûre (24 h maximum) et calcul de la remise en stock.
 */
import { z } from 'zod';
import { LIMITS } from '@/constants/Config';
import type { PantryItem } from '@/types/Pantry';
import type { StockUpdate } from '@/utils/CookPlan';
import { roundQuantity } from '@/utils/Sanitize';

/** Durée pendant laquelle la dernière cuisson peut être annulée. */
export const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Dernière cuisson : quantités retirées, dans l'unité de chaque produit. */
export interface LastCook {
  title: string;
  cookedAt: string;
  restores: { itemId: number; amount: number }[];
}

const LastCookSchema = z.object({
  title: z.string().max(200),
  cookedAt: z.string().max(40),
  restores: z.array(z.object({ itemId: z.number().int().positive(), amount: z.number().positive() })).max(200),
});

/**
 * Prépare l'enregistrement d'une cuisson.
 * @param title titre de la recette
 * @param updates nouvelles quantités appliquées
 * @param now date de la cuisson
 * @returns cuisson à mémoriser
 */
export function buildLastCook(title: string, updates: StockUpdate[], now: Date): LastCook {
  const restores = updates
    .map(({ item, remaining }) => ({ itemId: item.id, amount: roundQuantity(item.quantity - remaining) }))
    .filter((restore) => restore.amount > 0);
  return { title, cookedAt: now.toISOString(), restores };
}

/**
 * Relit la dernière cuisson enregistrée.
 * @param json valeur du réglage
 * @param now date actuelle
 * @returns cuisson annulable, ou null (absente, corrompue ou plus de 24 h)
 */
export function parseLastCook(json: string | null, now: Date): LastCook | null {
  if (!json) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  const parsed = LastCookSchema.safeParse(raw);
  if (!parsed.success) return null;
  const cookedAt = Date.parse(parsed.data.cookedAt);
  if (Number.isNaN(cookedAt) || now.getTime() - cookedAt > UNDO_WINDOW_MS || cookedAt > now.getTime()) return null;
  return parsed.data;
}

/**
 * Temps restant avant que la cuisson ne soit plus annulable.
 * @param lastCook cuisson mémorisée
 * @param now date actuelle
 * @returns millisecondes (0 si déjà expirée)
 */
export function msUntilUndoExpires(lastCook: LastCook, now: Date): number {
  return Math.max(0, Date.parse(lastCook.cookedAt) + UNDO_WINDOW_MS - now.getTime());
}

/**
 * Calcule la remise en stock : les quantités retirées sont rajoutées au stock actuel.
 * @param lastCook cuisson à annuler
 * @param items produits actuels de l'inventaire
 * @returns nouvelles quantités (produits supprimés depuis ignorés)
 */
export function computeRestores(lastCook: LastCook, items: PantryItem[]): { item: PantryItem; quantity: number }[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return lastCook.restores.flatMap(({ itemId, amount }) => {
    const item = byId.get(itemId);
    if (!item) return [];
    return [{ item, quantity: Math.min(LIMITS.quantityMax, roundQuantity(item.quantity + amount)) }];
  });
}
