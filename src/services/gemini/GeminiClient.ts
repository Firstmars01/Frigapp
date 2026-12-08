/**
 * Fichier : GeminiClient.ts
 * Rôle : appels HTTP bas niveau à l'API Google Gemini (liste des modèles, génération JSON).
 * La clé est envoyée dans l'en-tête "x-goog-api-key", jamais dans l'URL (évite les fuites dans les logs).
 */
import { GEMINI_BASE_URL, TIMEOUTS } from '@/constants/Config';
import { UserFacingError } from '@/utils/Errors';
import { fetchWithTimeout, readJsonSafely } from '@/utils/Http';
import { isValidModelName } from '@/utils/Sanitize';

export type GeminiErrorKind = 'no_key' | 'invalid_key' | 'quota' | 'region' | 'model' | 'server' | 'blocked' | 'bad_response' | 'bad_request';

/** Erreur IA avec message lisible par l'utilisateur. */
export class GeminiError extends UserFacingError {
  readonly kind: GeminiErrorKind;

  constructor(kind: GeminiErrorKind, message: string) {
    super(message);
    this.name = 'GeminiError';
    this.kind = kind;
  }
}

/** Morceau de message envoyé à Gemini (texte ou image). */
export interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

interface GenerateParams {
  apiKey: string;
  model: string;
  systemInstruction: string;
  parts: GeminiPart[];
  responseSchema: Record<string, unknown>;
  temperature: number;
}

interface ErrorBody {
  error?: { status?: string; details?: Array<{ reason?: string }> };
}

interface GenerateBody {
  promptFeedback?: { blockReason?: string };
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: Array<{ text?: string; thought?: boolean }> };
  }>;
}

interface ModelsBody {
  models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
}

// Modèles non textuels exclus de la liste proposée
const NON_TEXT_MODELS = /(image|tts|audio|live|embedding|robotics|computer|veo|imagen|aqa)/;

// Codes HTTP indiquant une indisponibilité passagère de Google (surcharge, maintenance)
const RETRYABLE_STATUS = new Set([500, 502, 503, 504]);
// Délais d'attente entre les tentatives (2 nouvelles tentatives au maximum)
const RETRY_DELAYS_MS = [1500, 4000];

/**
 * Attend un délai.
 * @param ms durée en millisecondes
 */
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Appelle Gemini en réessayant automatiquement si le service est momentanément surchargé.
 * @param url adresse appelée
 * @param init options fetch
 * @param timeoutMs délai maximum par tentative
 * @returns dernière réponse obtenue
 */
async function fetchGemini(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  let response = await fetchWithTimeout(url, init, timeoutMs);
  for (const delay of RETRY_DELAYS_MS) {
    if (!RETRYABLE_STATUS.has(response.status)) break;
    await wait(delay);
    response = await fetchWithTimeout(url, init, timeoutMs);
  }
  return response;
}

/**
 * Traduit une réponse HTTP en erreur claire, sans exposer la clé ni le détail technique.
 * @param response réponse en échec
 * @returns erreur à lever
 */
async function toGeminiError(response: Response): Promise<GeminiError> {
  const body = (await readJsonSafely(response)) as ErrorBody | null;
  const reasons = [body?.error?.status ?? '', ...(body?.error?.details ?? []).map((d) => d.reason ?? '')].join(' ');

  if (reasons.includes('API_KEY_INVALID') || response.status === 401) {
    return new GeminiError('invalid_key', 'Clé API invalide. Vérifie-la dans les Réglages.');
  }
  if (reasons.includes('FAILED_PRECONDITION')) {
    return new GeminiError('region', "L'offre gratuite de ce modèle n'est pas disponible dans ta région. Essaie un autre modèle.");
  }
  if (response.status === 403) {
    return new GeminiError('invalid_key', "Clé refusée : l'API Gemini n'est peut-être pas activée pour ce projet.");
  }
  if (response.status === 404) {
    return new GeminiError('model', 'Modèle IA introuvable. Choisis un autre modèle dans les Réglages.');
  }
  if (response.status === 429) {
    return new GeminiError('quota', 'Quota gratuit atteint. Réessaie plus tard ou change de modèle dans les Réglages.');
  }
  if (response.status === 503) {
    return new GeminiError('server', 'Le modèle IA est surchargé en ce moment. Réessaie, ou choisis un autre modèle dans les Réglages.');
  }
  if (response.status >= 500) {
    return new GeminiError('server', 'Service IA indisponible. Réessaie dans quelques minutes ou change de modèle dans les Réglages.');
  }
  return new GeminiError('bad_request', `Requête refusée par l'IA (code ${response.status}).`);
}

/**
 * Liste les modèles de texte utilisables avec cette clé (sert aussi de test de la clé, sans consommer de quota).
 * @param apiKey clé de l'utilisateur
 * @returns noms de modèles (ex : "gemini-2.5-flash")
 */
export async function listModels(apiKey: string): Promise<string[]> {
  const response = await fetchGemini(
    `${GEMINI_BASE_URL}/models?pageSize=200`,
    { method: 'GET', headers: { 'x-goog-api-key': apiKey } },
    TIMEOUTS.short,
  );
  if (!response.ok) throw await toGeminiError(response);
  const body = (await readJsonSafely(response)) as ModelsBody | null;
  return (body?.models ?? [])
    .filter((model) => model.supportedGenerationMethods?.includes('generateContent'))
    .map((model) => (model.name ?? '').replace(/^models\//, ''))
    .filter((name) => isValidModelName(name) && name.startsWith('gemini-') && !NON_TEXT_MODELS.test(name));
}

/**
 * Classe les modèles du meilleur au moins bon parmi ceux de l'offre gratuite :
 * d'abord les "flash" (les plus intelligents en gratuit), stables puis préversions,
 * puis les "flash-lite" (plus légers, en secours), et les "pro" en dernier (payants) ;
 * à groupe égal, la version la plus récente d'abord.
 * @param models modèles disponibles
 * @returns modèles triés
 */
export function rankModels(models: string[]): string[] {
  const version = (name: string): number => Number(/^gemini-(\d+(?:\.\d+)?)/.exec(name)?.[1] ?? 0);
  const group = (name: string): number => {
    if (/-flash$/.test(name)) return 0;
    if (name.includes('flash') && !name.includes('flash-lite')) return 1;
    if (/-flash-lite$/.test(name)) return 2;
    if (name.includes('flash-lite')) return 3;
    return 4;
  };
  return [...models].sort((a, b) => group(a) - group(b) || version(b) - version(a));
}

/**
 * Vérifie qu'un modèle répond réellement avec cette clé (requête minuscule, quota minimal).
 * @param apiKey clé de l'utilisateur
 * @param model nom du modèle
 * @returns vrai si le modèle a répondu sans erreur
 */
export async function probeModel(apiKey: string, model: string): Promise<boolean> {
  if (!isValidModelName(model)) return false;
  try {
    const response = await fetchWithTimeout(
      `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Réponds simplement : OK' }] }],
          generationConfig: { maxOutputTokens: 32 },
        }),
      },
      TIMEOUTS.short,
    );
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Appelle Gemini en mode JSON structuré.
 * @param params clé, modèle, consignes, contenu, schéma de réponse
 * @returns JSON renvoyé par le modèle (non validé : à valider par l'appelant)
 */
export async function generateJson(params: GenerateParams): Promise<unknown> {
  if (!isValidModelName(params.model)) throw new GeminiError('model', 'Nom de modèle IA invalide.');
  const response = await fetchGemini(
    `${GEMINI_BASE_URL}/models/${encodeURIComponent(params.model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': params.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemInstruction }] },
        contents: [{ role: 'user', parts: params.parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          temperature: params.temperature,
        },
      }),
    },
    TIMEOUTS.ai,
  );
  if (!response.ok) throw await toGeminiError(response);

  const body = (await readJsonSafely(response)) as GenerateBody | null;
  if (body?.promptFeedback?.blockReason) {
    throw new GeminiError('blocked', "L'IA a refusé de traiter cette demande.");
  }
  const candidate = body?.candidates?.[0];
  // Ignore les éventuelles parties de "réflexion" du modèle
  const text = (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === 'string')
    .map((part) => part.text)
    .join('');
  if (!text) throw new GeminiError('bad_response', "L'IA n'a renvoyé aucune réponse. Réessaie.");

  try {
    return JSON.parse(text) as unknown;
  } catch {
    const truncated = candidate?.finishReason === 'MAX_TOKENS';
    throw new GeminiError('bad_response', truncated ? 'Réponse de l’IA trop longue, réessaie.' : 'Réponse de l’IA illisible. Réessaie.');
  }
}
