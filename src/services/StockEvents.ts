/**
 * Fichier : StockEvents.ts
 * Rôle : actions à lancer après chaque changement du stock : rappels de péremption et widget
 * d'écran d'accueil. Aucune erreur ne remonte (ce sont des mises à jour d'arrière-plan).
 */
import { refreshSilently } from '@/services/NotificationService';
import { refreshExpiryWidget } from '@/widget/WidgetService';

/** Met à jour les rappels et le widget après un changement du stock. */
export async function onStockChanged(): Promise<void> {
  await Promise.all([refreshSilently(), refreshExpiryWidget()]);
}
