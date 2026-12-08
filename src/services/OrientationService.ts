/**
 * Fichier : OrientationService.ts
 * Rôle : orientation de l'écran : portrait uniquement sur téléphone, libre (portrait ou paysage)
 * sur tablette.
 */
import { Dimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { logDevError } from '@/utils/Errors';
import { getLayoutMode } from '@/utils/LayoutMode';

/** Bloque le portrait sur téléphone ; laisse tourner l'écran sur tablette. */
export async function applyOrientationPolicy(): Promise<void> {
  // Taille physique de l'écran : ne dépend pas de l'orientation actuelle
  const screen = Dimensions.get('screen');
  const lock = getLayoutMode(screen.width, screen.height).isTablet
    ? ScreenOrientation.OrientationLock.DEFAULT
    : ScreenOrientation.OrientationLock.PORTRAIT_UP;
  try {
    await ScreenOrientation.lockAsync(lock);
  } catch (error) {
    logDevError('Orientation non appliquée', error);
  }
}
