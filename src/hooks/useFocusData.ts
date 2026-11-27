/**
 * Fichier : useFocusData.ts
 * Rôle : charge des données à chaque affichage d'un écran (les onglets restent ainsi synchronisés).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { toUserMessage } from '@/utils/Errors';

/**
 * Charge des données quand l'écran devient visible.
 * @param loader fonction de chargement stable (définie hors composant)
 * @param initial valeur initiale stable
 * @param errorMessage message affiché en cas d'échec
 * @returns données, état de chargement, erreur et fonction de rechargement
 */
export function useFocusData<T>(loader: () => Promise<T>, initial: T, errorMessage: string) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await loader());
      setError(null);
    } catch (caught) {
      setError(toUserMessage(caught, errorMessage));
    } finally {
      setLoading(false);
    }
  }, [loader, errorMessage]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, loading, error, reload };
}
