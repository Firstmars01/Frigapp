/**
 * Fichier : useScreenFocus.ts
 * Rôle : indique si l'écran est affiché (utile pour couper la caméra quand on change d'onglet).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

/**
 * Suit la visibilité de l'écran courant.
 * @returns vrai si l'écran est affiché
 */
export function useScreenFocus(): boolean {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  return focused;
}
