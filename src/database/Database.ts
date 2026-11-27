/**
 * Fichier : Database.ts
 * Rôle : ouverture unique de la base SQLite locale "pantry.db" et migrations versionnées
 * (PRAGMA user_version). Toutes les requêtes de l'app passent par getDatabase().
 */
import * as SQLite from 'expo-sqlite';
import { CATEGORIES, UNITS } from '@/constants/Categories';

const DATABASE_NAME = 'pantry.db';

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
const MIGRATIONS: readonly string[] = [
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
];

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Applique les migrations manquantes, chacune dans une transaction.
 * @param db base ouverte
 */
async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;
  for (let index = currentVersion; index < MIGRATIONS.length; index++) {
    const sql = MIGRATIONS[index] ?? '';
    const nextVersion = index + 1;
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      // nextVersion est un entier calculé par le code : pas d'injection possible
      await db.execAsync(`PRAGMA user_version = ${nextVersion}`);
    });
  }
}

/**
 * Ouvre la base et la met à jour.
 * @returns base prête à l'emploi
 */
async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await runMigrations(db);
  return db;
}

/**
 * Renvoie la connexion partagée (ouverte au premier appel).
 * @returns base SQLite
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndMigrate().catch((error: unknown) => {
      // Permet une nouvelle tentative au prochain appel
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/**
 * Exécute une fonction dans une transaction (tout ou rien).
 * @param task opérations à exécuter
 */
export async function runInTransaction(task: () => Promise<void>): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(task);
}
