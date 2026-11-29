/**
 * Fichier : SessionStore.ts
 * Rôle : mémoire de session : valeurs gardées en mémoire tant que l'application reste ouverte
 * (perdues à la fermeture de l'app, jamais écrites sur le téléphone).
 */

// Valeurs partagées par tous les écrans, indexées par une clé
const values = new Map<string, unknown>();

/**
 * Lit une valeur de session.
 * @param key clé
 * @param initial valeur renvoyée si rien n'a encore été écrit
 * @returns valeur mémorisée ou valeur initiale
 */
export function readSessionValue<T>(key: string, initial: T): T {
  return values.has(key) ? (values.get(key) as T) : initial;
}

/**
 * Écrit une valeur de session.
 * @param key clé
 * @param value valeur à mémoriser
 */
export function writeSessionValue<T>(key: string, value: T): void {
  values.set(key, value);
}
