/**
 * Fichier : AliasHooks.mjs
 * Rôle : hooks de résolution Node pour les tests : traduit l'alias "@/" vers "src/"
 * et ajoute l'extension .ts / .tsx aux imports sans extension.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const EXTENSIONS = ['.ts', '.tsx', '/index.ts'];

/**
 * Cherche le fichier réel correspondant à un chemin sans extension.
 * @param basePath chemin absolu sans extension
 * @returns URL du fichier trouvé, ou null
 */
function findWithExtension(basePath) {
  if (path.extname(basePath) && existsSync(basePath)) return pathToFileURL(basePath).href;
  for (const extension of EXTENSIONS) {
    const candidate = basePath + extension;
    if (existsSync(candidate)) return pathToFileURL(candidate).href;
  }
  return null;
}

/**
 * Hook de résolution des modules.
 * @param specifier texte de l'import
 * @param context contexte Node
 * @param nextResolve résolveur suivant
 * @returns résolution
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const url = findWithExtension(path.join(ROOT, 'src', specifier.slice(2)));
    if (url) return { url, shortCircuit: true };
  }
  if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const url = findWithExtension(path.resolve(parentDir, specifier));
    if (url) return { url, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
