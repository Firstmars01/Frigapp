/**
 * Fichier : WidgetService.tsx
 * Rôle : calcul et rafraîchissement du widget "Péremptions" (depuis l'app après un changement
 * de stock, ou depuis Android toutes les 30 minutes via le gestionnaire de tâches).
 */
import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';
import * as PantryRepository from '@/database/PantryRepository';
import { logDevError } from '@/utils/Errors';
import { buildWidgetSummary } from '@/utils/WidgetSummary';
import { ExpiryWidget } from '@/widget/ExpiryWidget';

/** Nom du widget (doit correspondre à la configuration dans app.json). */
export const EXPIRY_WIDGET_NAME = 'Expiry';

/**
 * Construit le widget à partir de l'inventaire actuel.
 * @returns widget prêt à dessiner (message de secours si l'inventaire est illisible)
 */
export async function renderExpiryWidget() {
  try {
    return <ExpiryWidget summary={buildWidgetSummary(await PantryRepository.findAll())} />;
  } catch (error) {
    logDevError('Widget : inventaire illisible', error);
    return <ExpiryWidget summary={null} />;
  }
}

/** Met à jour les widgets posés sur l'écran d'accueil (sans effet s'il n'y en a pas). */
export async function refreshExpiryWidget(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await requestWidgetUpdate({ widgetName: EXPIRY_WIDGET_NAME, renderWidget: () => renderExpiryWidget() });
  } catch (error) {
    // Le widget est un bonus : une erreur ne doit jamais gêner l'app
    logDevError('Widget non mis à jour', error);
  }
}
