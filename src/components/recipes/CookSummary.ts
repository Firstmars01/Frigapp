/**
 * Fichier : CookSummary.ts
 * Rôle : bilan de la déduction du stock (avec ajout des épuisés aux courses et annulation)
 * et confirmation de l'annulation de la dernière cuisson.
 */
import { Alert } from 'react-native';
import * as CookingService from '@/services/CookingService';
import type { CookResult } from '@/services/CookingService';
import * as ShoppingService from '@/services/ShoppingService';
import { toUserMessage } from '@/utils/Errors';
import { pluralize } from '@/utils/Format';

type AlertButton = { text: string; style?: 'cancel' | 'destructive'; onPress?: () => void };

/**
 * Construit le texte du bilan.
 * @param result bilan renvoyé par le service
 * @returns lignes de texte
 */
function buildLines(result: CookResult): string[] {
  const lines = [`${pluralize(result.updatedCount, 'produit mis à jour', 'produits mis à jour')}.`];
  if (result.unlinked.length > 0) lines.push(`Absents de l'inventaire : ${result.unlinked.join(', ')}.`);
  if (result.invalid.length > 0) lines.push(`Quantités illisibles, non déduites : ${result.invalid.join(', ')}.`);
  if (result.incompatible.length > 0) lines.push(`Unités incompatibles, non déduits : ${result.incompatible.join(', ')}.`);
  if (result.emptied.length > 0) lines.push(`Petit reste retiré aussi : ${result.emptied.join(', ')}.`);
  if (result.depleted.length > 0) lines.push(`Épuisés : ${result.depleted.map((item) => item.name).join(', ')}.`);
  return lines;
}

/** Demande confirmation puis annule la dernière cuisson (quantités remises en stock). */
export function confirmUndoLastCook(): void {
  Alert.alert('Annuler la dernière cuisson ?', "Les quantités retirées seront remises dans ton inventaire et l'historique sera rétabli.", [
    { text: 'Non', style: 'cancel' },
    {
      text: 'Annuler la cuisson',
      style: 'destructive',
      onPress: () => {
        CookingService.undoLastCook()
          .then((count) => Alert.alert('Stock rétabli', `${pluralize(count, 'produit remis', 'produits remis')} en stock.`))
          .catch((error: unknown) => Alert.alert('Annulation impossible', toUserMessage(error, 'Une erreur est survenue.')));
      },
    },
  ]);
}

/**
 * Affiche le bilan de cuisson.
 * @param result bilan renvoyé par le service
 */
export function showCookSummary(result: CookResult): void {
  const buttons: AlertButton[] = [{ text: 'OK', style: 'cancel' }];
  if (result.depleted.length > 0) {
    buttons.push({
      text: 'Ajouter aux courses',
      onPress: () => {
        ShoppingService.addFromPantryItems(result.depleted).catch(() =>
          Alert.alert('Erreur', "Impossible d'ajouter à la liste de courses."),
        );
      },
    });
  }
  // Toujours possible : l'annulation retire au moins la recette de l'historique
  buttons.push({ text: 'Annuler', style: 'destructive', onPress: confirmUndoLastCook });
  Alert.alert('Bon appétit !', buildLines(result).join('\n'), buttons);
}
