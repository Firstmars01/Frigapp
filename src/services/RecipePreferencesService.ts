/**
 * Fichier : RecipePreferencesService.ts
 * Rôle : réglages des recettes : ustensiles cochés (aucun = pas de contrainte) et nombre de
 * personnes par défaut (dernier choix mémorisé).
 */
import { SETTING_KEYS } from '@/constants/Config';
import type { Utensil } from '@/constants/RecipeOptions';
import * as SettingsRepository from '@/database/SettingsRepository';
import { parseServingsSetting, parseUtensils, serializeUtensils } from '@/utils/RecipePreferences';
import { clampServings } from '@/utils/RecipeScaling';

/**
 * Ustensiles cochés par l'utilisateur.
 * @returns ustensiles (liste vide = aucune contrainte)
 */
export async function getUtensils(): Promise<Utensil[]> {
  return parseUtensils(await SettingsRepository.getSetting(SETTING_KEYS.utensils));
}

/**
 * Enregistre les ustensiles cochés.
 * @param utensils ustensiles
 */
export async function setUtensils(utensils: Utensil[]): Promise<void> {
  await SettingsRepository.setSetting(SETTING_KEYS.utensils, serializeUtensils(utensils));
}

/**
 * Nombre de personnes proposé par défaut.
 * @returns 1 à 12 (2 si jamais choisi)
 */
export async function getDefaultServings(): Promise<number> {
  return parseServingsSetting(await SettingsRepository.getSetting(SETTING_KEYS.recipeServings));
}

/**
 * Mémorise le dernier nombre de personnes choisi.
 * @param servings nombre de personnes
 */
export async function setDefaultServings(servings: number): Promise<void> {
  await SettingsRepository.setSetting(SETTING_KEYS.recipeServings, String(clampServings(servings)));
}
