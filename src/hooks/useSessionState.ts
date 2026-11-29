/**
 * Fichier : useSessionState.ts
 * Rôle : équivalent de useState dont la valeur survit au changement d'onglet
 * (gardée en mémoire tant que l'application est ouverte).
 */
import { useState } from 'react';
import { readSessionValue, writeSessionValue } from '@/utils/SessionStore';

type Update<T> = T | ((previous: T) => T);

/**
 * État mémorisé pour la session.
 * @param key clé unique de la valeur
 * @param initial valeur de départ à la première ouverture
 * @returns valeur courante et fonction de mise à jour
 */
export function useSessionState<T>(key: string, initial: T): [T, (update: Update<T>) => void] {
  const [value, setValue] = useState<T>(() => readSessionValue(key, initial));

  /**
   * Met à jour la valeur à l'écran et en mémoire de session.
   * @param update nouvelle valeur ou fonction de calcul depuis la précédente
   */
  const update = (next: Update<T>) => {
    const previous = readSessionValue(key, initial);
    const resolved = typeof next === 'function' ? (next as (old: T) => T)(previous) : next;
    writeSessionValue(key, resolved);
    setValue(resolved);
  };

  return [value, update];
}
