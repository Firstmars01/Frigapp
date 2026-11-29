/**
 * Fichier : SettingValues.ts
 * Rôle : conversion des réglages oui/non entre la base (texte "1" / "0") et l'application.
 */

/**
 * Lit un réglage oui/non.
 * @param value valeur enregistrée, ou null si jamais enregistrée
 * @param defaultValue valeur utilisée si absente ou illisible
 * @returns vrai si activé
 */
export function parseEnabledSetting(value: string | null, defaultValue: boolean): boolean {
  if (value === '1') return true;
  if (value === '0') return false;
  return defaultValue;
}

/**
 * Prépare un réglage oui/non pour la base.
 * @param enabled état
 * @returns "1" ou "0"
 */
export function serializeEnabledSetting(enabled: boolean): string {
  return enabled ? '1' : '0';
}
