/**
 * Fichier : useTheme.ts
 * Rôle : fournit la palette (clair/sombre selon le téléphone) et des styles mémorisés.
 */
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { DarkPalette, LightPalette, type Palette } from '@/constants/Colors';

/**
 * Renvoie la palette du thème courant.
 * @returns palette claire ou sombre
 */
export function usePalette(): Palette {
  return useColorScheme() === 'dark' ? DarkPalette : LightPalette;
}

/**
 * Crée des styles dépendant du thème, recalculés uniquement si le thème change.
 * @param factory fonction (définie hors composant) qui crée les styles
 * @returns styles
 */
export function useThemedStyles<T>(factory: (palette: Palette) => T): T {
  const palette = usePalette();
  return useMemo(() => factory(palette), [factory, palette]);
}
