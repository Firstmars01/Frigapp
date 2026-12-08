/**
 * Fichier : useLayoutMode.ts
 * Rôle : mise en page courante (tablette, deux colonnes), recalculée quand l'écran tourne.
 */
import { useWindowDimensions } from 'react-native';
import { getLayoutMode, type LayoutMode } from '@/utils/LayoutMode';

/**
 * Mise en page à appliquer à l'écran actuel.
 * @returns mode tablette et deux colonnes
 */
export function useLayoutMode(): LayoutMode {
  const { width, height } = useWindowDimensions();
  return getLayoutMode(width, height);
}
