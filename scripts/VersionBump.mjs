/**
 * Fichier : VersionBump.mjs
 * Rôle : augmente automatiquement la version de l'app dans app.json avant chaque build
 * (version "1.0.4" -> "1.0.5" et android.versionCode 4 -> 5, exigé par Android pour une mise à jour).
 * Utilisation : node scripts/VersionBump.mjs [chemin/vers/app.json]  -> affiche la nouvelle version.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * Calcule la configuration avec la version suivante (sans modifier l'original).
 * @param {{ expo: { version: string, android?: { versionCode?: number } } }} config contenu de app.json
 * @returns {object} nouvelle configuration
 * @throws {Error} si la version n'est pas au format "X.Y.Z"
 */
export function bumpVersion(config) {
  const match = SEMVER.exec(String(config.expo?.version ?? ''));
  if (!match) throw new Error(`Version invalide dans app.json : "${config.expo?.version}" (attendu : X.Y.Z).`);
  const [, major, minor, patch] = match;
  const android = config.expo.android ?? {};
  const currentCode = Number.isInteger(android.versionCode) ? android.versionCode : 0;
  return {
    ...config,
    expo: {
      ...config.expo,
      version: `${major}.${minor}.${Number(patch) + 1}`,
      android: { ...android, versionCode: currentCode + 1 },
    },
  };
}

/**
 * Lit app.json, écrit la version suivante et l'affiche.
 * @param {string} appJsonPath chemin du fichier app.json
 */
function main(appJsonPath) {
  const config = JSON.parse(readFileSync(appJsonPath, 'utf8'));
  const next = bumpVersion(config);
  writeFileSync(appJsonPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  process.stdout.write(next.expo.version);
}

// Exécuté seulement en ligne de commande (pas lors d'un import par les tests)
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(path.resolve(process.argv[2] ?? 'app.json'));
}
