/**
 * Fichier : Database.ts
 * Rôle : ouverture unique de la base SQLite locale "pantry.db" et migrations versionnées
 * (PRAGMA user_version, migrations dans Migrations.ts). Toutes les requêtes passent par getDatabase().
 */
import * as SQLite from 'expo-sqlite';
import { MIGRATIONS } from '@/database/Migrations';

const DATABASE_NAME = 'pantry.db';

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
