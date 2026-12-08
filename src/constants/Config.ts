/**
 * Fichier : Config.ts
 * Rôle : constantes de configuration (URL des API, délais, limites de sécurité, notifications).
 * Aucune clé API ici : la clé Gemini est saisie par l'utilisateur et stockée dans SecureStore.
 */

export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
export const AI_STUDIO_KEY_URL = 'https://aistudio.google.com/apikey';
export const OFF_BASE_URL = 'https://world.openfoodfacts.org/api/v2/product';

/** User-Agent demandé par Open Food Facts pour identifier les applications. */
export const APP_USER_AGENT = 'Frigapp/1.0 (Android; application personnelle)';

/** Délais maximum des requêtes réseau (millisecondes). */
export const TIMEOUTS = {
  short: 15_000,
  ai: 90_000,
} as const;

/** Limites appliquées aux entrées (formulaires, IA, import). */
export const LIMITS = {
  nameMax: 80,
  wishMax: 200,
  stepMax: 600,
  recipeTitleMax: 120,
  recipeMaxIngredients: 60,
  recipeMaxSteps: 40,
  prepTimeMaxMinutes: 600,
  totalTimeMaxMinutes: 4320,
  marinadeMaxMinutes: 2880,
  cookingMaxMinutes: 1440,
  servingsMin: 1,
  servingsMax: 12,
  servingsDefault: 2,
  historyMax: 200,
  avoidTitlesMax: 150,
  mustUseMax: 5,
  quantityMax: 100_000,
  maxDetectedItems: 60,
  maxItemsForAi: 300,
  imageMaxBase64Length: 15 * 1024 * 1024,
  importMaxBytes: 5 * 1024 * 1024,
  importMaxRows: 10_000,
} as const;

/** Paramètres des rappels de péremption. */
export const NOTIFICATION_CONFIG = {
  channelId: 'expiry-alerts',
  hour: 9,
  daysBefore: 2,
  maxScheduled: 60,
  maxNamesInBody: 5,
} as const;

/** Clés de la table app_settings. */
export const SETTING_KEYS = {
  notificationsEnabled: 'notifications_enabled',
  soundsEnabled: 'sounds_enabled',
  lastCook: 'last_cook',
  utensils: 'utensils',
  recipeServings: 'recipe_servings',
  geminiModel: 'gemini_model',
  geminiModelManual: 'gemini_model_manual',
} as const;
