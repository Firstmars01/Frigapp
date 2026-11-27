/**
 * Fichier : SettingsRepository.ts
 * Rôle : réglages non sensibles stockés en clé/valeur (la clé API, elle, va dans SecureStore).
 */
import { getDatabase } from '@/database/Database';

/**
 * Lit un réglage.
 * @param key nom du réglage
 * @returns valeur ou null
 */
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]);
  return row?.value ?? null;
}

/**
 * Enregistre un réglage (création ou remplacement).
 * @param key nom du réglage
 * @param value valeur
 */
export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}
