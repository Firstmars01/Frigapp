/**
 * Fichier : Migrations.ts
 * Rôle : schéma de la base SQLite, une entrée par version (PRAGMA user_version).
 * Ne jamais modifier une migration existante : en ajouter une à la fin.
 * Version 2 : nombre de personnes et temps total des recettes, table d'historique.
 * Version 3 : temps de marinade et de cuisson séparés, historique limité aux recettes cuisinées.
 */
import { CATEGORIES, UNITS } from '@/constants/Categories';

/**
 * Construit une liste SQL de littéraux à partir de constantes du code (jamais d'entrée utilisateur).
 * @param values valeurs constantes
 * @returns texte "'a','b'"
 */
function sqlList(values: readonly string[]): string {
  return values.map((value) => `'${value.replace(/'/g, "''")}'`).join(', ');
}

const CATEGORY_CHECK = sqlList(CATEGORIES);
const UNIT_CHECK = sqlList(UNITS);

// Chaque entrée = une version du schéma. Ne jamais modifier une migration existante : en ajouter une.
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE IF NOT EXISTS pantry_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN (${CATEGORY_CHECK})),
    quantity REAL NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    unit TEXT NOT NULL DEFAULT 'unité' CHECK (unit IN (${UNIT_CHECK})),
    expiry_date TEXT NULL,
    is_permanent INTEGER NOT NULL DEFAULT 0 CHECK (is_permanent IN (0, 1)),
    barcode TEXT NULL,
    image_url TEXT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_pantry_expiry ON pantry_items (expiry_date);
  CREATE INDEX IF NOT EXISTS idx_pantry_category ON pantry_items (category);

  CREATE TABLE IF NOT EXISTS saved_recipes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    prep_time_minutes INTEGER,
    ingredients_json TEXT NOT NULL,
    steps_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shopping_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    unit TEXT NOT NULL DEFAULT 'unité' CHECK (unit IN (${UNIT_CHECK})),
    category TEXT NOT NULL DEFAULT 'Placard' CHECK (category IN (${CATEGORY_CHECK})),
    is_checked INTEGER NOT NULL DEFAULT 0 CHECK (is_checked IN (0, 1)),
    pantry_item_id INTEGER NULL REFERENCES pantry_items(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  `
  ALTER TABLE saved_recipes ADD COLUMN servings INTEGER NOT NULL DEFAULT 2 CHECK (servings BETWEEN 1 AND 12);
  ALTER TABLE saved_recipes ADD COLUMN total_time_minutes INTEGER NULL;
  -- Avant la version 2, une marinade était notée dans le temps de préparation (jusqu'à 24 h)
  UPDATE saved_recipes SET total_time_minutes = prep_time_minutes, prep_time_minutes = 600 WHERE prep_time_minutes > 600;

  CREATE TABLE IF NOT EXISTS recipe_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    servings INTEGER NOT NULL DEFAULT 2 CHECK (servings BETWEEN 1 AND 12),
    prep_time_minutes INTEGER NULL,
    total_time_minutes INTEGER NULL,
    urgency_score INTEGER NOT NULL DEFAULT 0,
    ingredients_json TEXT NOT NULL,
    steps_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_history_created ON recipe_history (created_at);
  `,
  `
  ALTER TABLE saved_recipes ADD COLUMN marinade_minutes INTEGER NULL;
  ALTER TABLE saved_recipes ADD COLUMN cooking_minutes INTEGER NULL;
  ALTER TABLE recipe_history ADD COLUMN marinade_minutes INTEGER NULL;
  ALTER TABLE recipe_history ADD COLUMN cooking_minutes INTEGER NULL;
  -- L'historique ne garde plus que les recettes cuisinées : l'ancien contenait toutes les générations
  DELETE FROM recipe_history;
  `,
];
