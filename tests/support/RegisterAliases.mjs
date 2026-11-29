/**
 * Fichier : RegisterAliases.mjs
 * Rôle : enregistre les hooks d'alias avant le lancement des tests (node --import).
 */
import { register } from 'node:module';

register('./AliasHooks.mjs', import.meta.url);
