/**
 * Fichier : CookSummary.ts
 * Rôle : affiche le bilan de la déduction du stock et propose d'ajouter les produits
 * épuisés à la liste de courses.
 */
import { Alert } from 'react-native';
import type { CookResult } from '@/services/CookingService';
import * as ShoppingService from '@/services/ShoppingService';
import { pluralize } from '@/utils/Format';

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
  if (result.depleted.length > 0) lines.push(`Épuisés : ${result.depleted.map((item) => item.name).join(', ')}.`);
  return lines;
}

/**
 * Affiche le bilan de cuisson.
 * @param result bilan renvoyé par le service
 */
export function showCookSummary(result: CookResult): void {
  const message = buildLines(result).join('\n');
  if (result.depleted.length === 0) {
    Alert.alert('Bon appétit !', message);
    return;
  }
  Alert.alert('Bon appétit !', message, [
    { text: 'OK', style: 'cancel' },
    {
      text: 'Ajouter aux courses',
      onPress: () => {
        ShoppingService.addFromPantryItems(result.depleted).catch(() =>
          Alert.alert('Erreur', "Impossible d'ajouter à la liste de courses."),
        );
      },
    },
  ]);
}
