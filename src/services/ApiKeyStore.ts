/**
 * Fichier : ApiKeyStore.ts
 * Rôle : stockage chiffré de la clé API Gemini de l'utilisateur (Android Keystore via expo-secure-store).
 * La clé n'est jamais écrite dans le code, dans SQLite, dans les logs ni dans les sauvegardes JSON.
 */
import * as SecureStore from 'expo-secure-store';
import { ValidationError } from '@/utils/Errors';

const STORAGE_KEY = 'gemini_api_key';
// Format permissif des clés Google AI Studio : lettres, chiffres, tirets et underscores
const API_KEY_FORMAT = /^[A-Za-z0-9_\-]{20,128}$/;

/**
 * Nettoie et vérifie le format d'une clé saisie.
 * @param raw texte collé par l'utilisateur
 * @returns clé nettoyée
 * @throws ValidationError si le format est invalide
 */
export function normalizeApiKey(raw: string): string {
  const key = raw.trim();
  if (!API_KEY_FORMAT.test(key)) {
    throw new ValidationError('Format de clé invalide. Copie la clé complète depuis Google AI Studio.');
  }
  return key;
}

/**
 * Lit la clé enregistrée.
 * @returns clé ou null si absente
 */
export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(STORAGE_KEY);
}

/**
 * Enregistre la clé de manière chiffrée.
 * @param key clé déjà normalisée
 */
export async function saveApiKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(STORAGE_KEY, normalizeApiKey(key));
}

/**
 * Supprime la clé du téléphone.
 */
export async function deleteApiKey(): Promise<void> {
  await SecureStore.deleteItemAsync(STORAGE_KEY);
}
