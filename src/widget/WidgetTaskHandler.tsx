/**
 * Fichier : WidgetTaskHandler.tsx
 * Rôle : réponse aux demandes d'Android pour le widget (ajout, mise à jour toutes les 30 min,
 * redimensionnement). L'appui sur le widget ouvre l'app directement (OPEN_APP), sans passer ici.
 */
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { EXPIRY_WIDGET_NAME, renderExpiryWidget } from '@/widget/WidgetService';

/**
 * Dessine le widget quand Android le demande.
 * @param props action demandée et fonction de rendu
 */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetInfo.widgetName !== EXPIRY_WIDGET_NAME) return;
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(await renderExpiryWidget());
      break;
    default:
      break;
  }
}
