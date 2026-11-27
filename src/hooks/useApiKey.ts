/**
 * Fichier : useApiKey.ts
 * Rôle : indique si une clé API est enregistrée (sans jamais exposer sa valeur à l'interface).
 */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getApiKey } from '@/services/ApiKeyStore';

/**
 * Suit la présence d'une clé API, revérifiée à chaque affichage de l'écran.
 * @returns présence de la clé, chargement, et fonction de rafraîchissement
 */
export function useApiKey() {
  const [hasKey, setHasKey] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      setHasKey((await getApiKey()) !== null);
    } catch {
      setHasKey(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return { hasKey, loading, refresh };
}
