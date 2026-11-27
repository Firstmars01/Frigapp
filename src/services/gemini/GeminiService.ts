/**
 * Fichier : GeminiService.ts
 * Rôle : fonctionnalités IA de haut niveau (test et enregistrement de la clé, choix du modèle,
 * analyse de photo, génération de recettes).
 */
import { LIMITS, SETTING_KEYS } from '@/constants/Config';
import * as SettingsRepository from '@/database/SettingsRepository';
import type { DetectedItem, PantryItem } from '@/types/Pantry';
import type { GeneratedRecipe, RecipeRequest } from '@/types/Recipe';
import { isValidModelName } from '@/utils/Sanitize';
import { getApiKey, normalizeApiKey, saveApiKey } from '@/services/ApiKeyStore';
import { GeminiError, generateJson, listModels, pickDefaultModel } from '@/services/gemini/GeminiClient';
import { toDetectedItems, toGeneratedRecipes } from '@/services/gemini/GeminiMappers';
import {
  RECIPES_RESPONSE_SCHEMA,
  RECIPES_SYSTEM_PROMPT,
  VISION_RESPONSE_SCHEMA,
  VISION_SYSTEM_PROMPT,
  buildRecipesPrompt,
} from '@/services/gemini/GeminiPrompts';

/** Résultat d'une vérification de clé. */
export interface KeyCheckResult {
  models: string[];
  selectedModel: string | null;
}

/**
 * Lit le modèle choisi.
 * @returns nom du modèle ou null
 */
export async function getSelectedModel(): Promise<string | null> {
  const value = await SettingsRepository.getSetting(SETTING_KEYS.geminiModel);
  return isValidModelName(value) ? value : null;
}

/**
 * Enregistre le modèle choisi par l'utilisateur.
 * @param model nom du modèle
 */
export async function selectModel(model: string): Promise<void> {
  if (!isValidModelName(model)) throw new GeminiError('model', 'Nom de modèle invalide.');
  await SettingsRepository.setSetting(SETTING_KEYS.geminiModel, model);
}

/**
 * Garde le modèle actuel s'il est encore disponible, sinon en choisit un automatiquement.
 * @param models modèles disponibles
 * @returns modèle retenu ou null
 */
async function ensureModel(models: string[]): Promise<string | null> {
  const current = await getSelectedModel();
  if (current && models.includes(current)) return current;
  const chosen = pickDefaultModel(models);
  if (chosen) await selectModel(chosen);
  return chosen;
}

/**
 * Teste une nouvelle clé puis l'enregistre seulement si elle fonctionne.
 * @param rawKey clé collée par l'utilisateur
 * @returns modèles disponibles et modèle retenu
 */
export async function verifyAndSaveKey(rawKey: string): Promise<KeyCheckResult> {
  const key = normalizeApiKey(rawKey);
  const models = await listModels(key);
  if (models.length === 0) throw new GeminiError('model', 'Aucun modèle Gemini disponible pour cette clé.');
  await saveApiKey(key);
  return { models, selectedModel: await ensureModel(models) };
}

/**
 * Teste la clé enregistrée.
 * @returns modèles disponibles et modèle retenu
 */
export async function testStoredKey(): Promise<KeyCheckResult> {
  const key = await getApiKey();
  if (!key) throw new GeminiError('no_key', 'Aucune clé enregistrée.');
  const models = await listModels(key);
  return { models, selectedModel: await ensureModel(models) };
}

/**
 * Récupère la clé et le modèle nécessaires à un appel.
 * @returns clé et modèle
 */
async function resolveConfig(): Promise<{ apiKey: string; model: string }> {
  const apiKey = await getApiKey();
  if (!apiKey) throw new GeminiError('no_key', 'Aucune clé API : ajoute ta clé Gemini dans les Réglages.');
  const model = (await getSelectedModel()) ?? (await ensureModel(await listModels(apiKey)));
  if (!model) throw new GeminiError('model', 'Aucun modèle Gemini disponible pour cette clé.');
  return { apiKey, model };
}

/**
 * Analyse une photo (ticket ou étagère) et liste les produits détectés.
 * @param base64Jpeg image JPEG encodée en base64
 * @returns produits détectés (à confirmer par l'utilisateur)
 */
export async function analyzePhoto(base64Jpeg: string): Promise<DetectedItem[]> {
  if (base64Jpeg.length === 0 || base64Jpeg.length > LIMITS.imageMaxBase64Length) {
    throw new GeminiError('bad_request', 'Photo trop lourde ou vide. Réessaie.');
  }
  const { apiKey, model } = await resolveConfig();
  const raw = await generateJson({
    apiKey,
    model,
    systemInstruction: VISION_SYSTEM_PROMPT,
    parts: [
      { inlineData: { mimeType: 'image/jpeg', data: base64Jpeg } },
      { text: 'Liste les produits alimentaires visibles sur cette photo.' },
    ],
    responseSchema: VISION_RESPONSE_SCHEMA,
    temperature: 0.2,
  });
  return toDetectedItems(raw);
}

/**
 * Génère 3 recettes à partir de l'inventaire.
 * @param items articles disponibles (déjà filtrés et limités)
 * @param request filtres choisis
 * @returns recettes validées
 */
export async function generateRecipes(items: PantryItem[], request: RecipeRequest): Promise<GeneratedRecipe[]> {
  const { apiKey, model } = await resolveConfig();
  const raw = await generateJson({
    apiKey,
    model,
    systemInstruction: RECIPES_SYSTEM_PROMPT,
    parts: [{ text: buildRecipesPrompt(items, request) }],
    responseSchema: RECIPES_RESPONSE_SCHEMA,
    temperature: 0.7,
  });
  const recipes = toGeneratedRecipes(raw, new Set(items.map((item) => item.id)));
  if (recipes.length === 0) {
    throw new GeminiError('bad_response', "L'IA a proposé des ingrédients absents de ton stock. Relance la génération.");
  }
  return recipes.slice(0, 3);
}
