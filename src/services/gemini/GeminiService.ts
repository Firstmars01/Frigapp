/**
 * Fichier : GeminiService.ts
 * Rôle : fonctionnalités IA de haut niveau (test et enregistrement de la clé, choix
 * automatique d'un modèle qui répond vraiment, bascule vers un autre modèle en cas de panne,
 * analyse de photo, génération de recettes).
 */
import { LIMITS, SETTING_KEYS } from '@/constants/Config';
import * as SettingsRepository from '@/database/SettingsRepository';
import type { DetectedItem, PantryItem } from '@/types/Pantry';
import type { GeneratedRecipe, RecipePromptContext, RecipeRequest } from '@/types/Recipe';
import { isValidModelName } from '@/utils/Sanitize';
import { getApiKey, normalizeApiKey, saveApiKey } from '@/services/ApiKeyStore';
import {
  GeminiError,
  generateJson,
  listModels,
  probeModel,
  rankModels,
  type GeminiErrorKind,
} from '@/services/gemini/GeminiClient';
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

// Nombre maximum de modèles testés à la suite (chaque test consomme une petite requête)
const MAX_PROBES = 5;
// Erreurs pour lesquelles un autre modèle a des chances de fonctionner
const FALLBACK_KINDS: ReadonlySet<GeminiErrorKind> = new Set(['server', 'quota', 'region', 'model']);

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
 * Trouve un modèle qui répond réellement, en commençant par le modèle actuel,
 * puis dans l'ordre de fiabilité (flash-lite d'abord), et l'enregistre.
 * @param apiKey clé de l'utilisateur
 * @param models modèles disponibles
 * @param exclude modèle à ne pas retenter (celui qui vient d'échouer)
 * @returns modèle retenu, ou null si aucun ne répond
 */
async function findWorkingModel(apiKey: string, models: string[], exclude?: string): Promise<string | null> {
  const current = await getSelectedModel();
  const ranked = rankModels(models);
  const ordered = current && models.includes(current) ? [current, ...ranked.filter((m) => m !== current)] : ranked;
  const candidates = ordered.filter((model) => model !== exclude).slice(0, MAX_PROBES);
  for (const model of candidates) {
    if (await probeModel(apiKey, model)) {
      await selectModel(model);
      return model;
    }
  }
  return null;
}

/**
 * Teste une nouvelle clé puis l'enregistre seulement si elle est reconnue par Google.
 * @param rawKey clé collée par l'utilisateur
 * @returns modèles disponibles et modèle retenu
 */
export async function verifyAndSaveKey(rawKey: string): Promise<KeyCheckResult> {
  const key = normalizeApiKey(rawKey);
  const models = await listModels(key);
  if (models.length === 0) throw new GeminiError('model', 'Aucun modèle Gemini disponible pour cette clé.');
  await saveApiKey(key);
  return { models, selectedModel: await findWorkingModel(key, models) };
}

/**
 * Teste la clé enregistrée et sélectionne un modèle qui répond.
 * @returns modèles disponibles et modèle retenu
 */
export async function testStoredKey(): Promise<KeyCheckResult> {
  const key = await getApiKey();
  if (!key) throw new GeminiError('no_key', 'Aucune clé enregistrée.');
  const models = await listModels(key);
  const selectedModel = await findWorkingModel(key, models);
  if (!selectedModel) {
    throw new GeminiError('server', 'Clé reconnue, mais aucun modèle ne répond pour le moment. Réessaie plus tard.');
  }
  return { models, selectedModel };
}

/**
 * Récupère la clé et le modèle nécessaires à un appel.
 * @returns clé et modèle
 */
async function resolveConfig(): Promise<{ apiKey: string; model: string }> {
  const apiKey = await getApiKey();
  if (!apiKey) throw new GeminiError('no_key', 'Aucune clé API : ajoute ta clé Gemini dans les Réglages.');
  const model = (await getSelectedModel()) ?? (await findWorkingModel(apiKey, await listModels(apiKey)));
  if (!model) throw new GeminiError('server', 'Aucun modèle Gemini ne répond pour le moment. Réessaie plus tard.');
  return { apiKey, model };
}

/**
 * Exécute un appel IA ; si le modèle est en panne, surchargé ou hors quota,
 * bascule automatiquement sur un autre modèle qui répond et réessaie une fois.
 * @param task appel à exécuter avec une clé et un modèle
 * @returns résultat de l'appel
 */
async function callWithFallback<T>(task: (apiKey: string, model: string) => Promise<T>): Promise<T> {
  const { apiKey, model } = await resolveConfig();
  try {
    return await task(apiKey, model);
  } catch (error) {
    const kind = (error as Partial<GeminiError>).kind;
    if (!kind || !FALLBACK_KINDS.has(kind)) throw error;
    const replacement = await findWorkingModel(apiKey, await listModels(apiKey), model);
    if (!replacement) throw error;
    return task(apiKey, replacement);
  }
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
  const raw = await callWithFallback((apiKey, model) =>
    generateJson({
      apiKey,
      model,
      systemInstruction: VISION_SYSTEM_PROMPT,
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: base64Jpeg } },
        { text: 'Liste les produits alimentaires visibles sur cette photo.' },
      ],
      responseSchema: VISION_RESPONSE_SCHEMA,
      temperature: 0.2,
    }),
  );
  return toDetectedItems(raw);
}

/**
 * Génère 3 recettes à partir de l'inventaire.
 * @param items articles disponibles (déjà filtrés et limités)
 * @param request filtres choisis
 * @param context ustensiles cochés et titres déjà vus
 * @returns recettes validées
 */
export async function generateRecipes(
  items: PantryItem[],
  request: RecipeRequest,
  context: RecipePromptContext,
): Promise<GeneratedRecipe[]> {
  const raw = await callWithFallback((apiKey, model) =>
    generateJson({
      apiKey,
      model,
      systemInstruction: RECIPES_SYSTEM_PROMPT,
      parts: [{ text: buildRecipesPrompt(items, request, context) }],
      responseSchema: RECIPES_RESPONSE_SCHEMA,
      temperature: 0.7,
    }),
  );
  const recipes = toGeneratedRecipes(raw, new Set(items.map((item) => item.id)), request.servings);
  if (recipes.length === 0) {
    throw new GeminiError('bad_response', "L'IA a proposé des ingrédients absents de ton stock. Relance la génération.");
  }
  return recipes.slice(0, 3);
}
