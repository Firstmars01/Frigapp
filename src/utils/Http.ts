/**
 * Fichier : Http.ts
 * Rôle : requêtes HTTP avec délai maximum et messages d'erreur réseau compréhensibles.
 */
import { UserFacingError } from '@/utils/Errors';

/**
 * Exécute fetch en l'annulant après un délai.
 * @param url adresse appelée
 * @param init options fetch
 * @param timeoutMs délai maximum en millisecondes
 * @returns réponse HTTP (quel que soit son code)
 * @throws UserFacingError si délai dépassé ou réseau indisponible
 */
export async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch {
    if (controller.signal.aborted) {
      throw new UserFacingError('Le service met trop de temps à répondre. Réessaie.');
    }
    throw new UserFacingError('Connexion impossible. Vérifie ta connexion Internet.');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Lit le corps JSON d'une réponse sans planter si le format est inattendu.
 * @param response réponse HTTP
 * @returns objet JSON, ou null si illisible
 */
export async function readJsonSafely(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}
