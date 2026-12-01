/**
 * Fichier : RecipeHistoryRepository.ts
 * Rôle : accès à la table recipe_history : les recettes réellement cuisinées (200 dernières),
 * une seule entrée par titre (une nouvelle cuisson met la date à jour).
 * Les fonctions d'écriture n'ouvrent pas de transaction : elles s'utilisent dans celle de la cuisson.
 */
import { LIMITS } from '@/constants/Config';
import type { CookedRecipe, HistoryRecipe } from '@/types/Recipe';
import { findSameTitleId, type TitleEntry } from '@/utils/TitleMatching';
import { getDatabase } from '@/database/Database';
import { parseIngredientsJson, parseStepsJson } from '@/database/RecipeJson';

interface HistoryRow {
  id: number;
  title: string;
  servings: number;
  prep_time_minutes: number | null;
  marinade_minutes: number | null;
  cooking_minutes: number | null;
  total_time_minutes: number | null;
  urgency_score: number;
  ingredients_json: string;
  steps_json: string;
  created_at: string;
}

const SELECT_COLUMNS =
  'SELECT id, title, servings, prep_time_minutes, marinade_minutes, cooking_minutes, total_time_minutes, urgency_score, ingredients_json, steps_json, created_at FROM recipe_history';

/**
 * Convertit une ligne SQL en recette d'historique.
 * @param row ligne brute
 * @returns recette
 */
function mapRow(row: HistoryRow): HistoryRecipe {
  return {
    id: row.id,
    title: row.title,
    servings: row.servings,
    prepTimeMinutes: row.prep_time_minutes,
    marinadeMinutes: row.marinade_minutes,
    cookingMinutes: row.cooking_minutes,
    totalTimeMinutes: row.total_time_minutes,
    urgencyScore: row.urgency_score,
    ingredients: parseIngredientsJson(row.ingredients_json),
    steps: parseStepsJson(row.steps_json),
    createdAt: row.created_at,
  };
}

/**
 * Liste l'historique, dernières cuissons d'abord.
 * @returns recettes cuisinées
 */
export async function findAll(): Promise<HistoryRecipe[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<HistoryRow>(`${SELECT_COLUMNS} ORDER BY created_at DESC, id DESC`);
  return rows.map(mapRow);
}

/**
 * Liste les titres les plus récents (pour ne pas les reproposer).
 * @param limit nombre maximum
 * @returns titres
 */
export async function findRecentTitles(limit: number): Promise<string[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ title: string }>('SELECT title FROM recipe_history ORDER BY created_at DESC, id DESC LIMIT ?', [limit]);
  return rows.map((row) => row.title);
}

/**
 * Cherche une recette déjà cuisinée portant le même titre (sans accents ni majuscules).
 * @param title titre
 * @returns identifiant et date de dernière cuisson, ou null
 */
export async function findByTitle(title: string): Promise<{ id: number; createdAt: string } | null> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TitleEntry & { created_at: string }>('SELECT id, title, created_at FROM recipe_history');
  const id = findSameTitleId(rows, title);
  const row = rows.find((entry) => entry.id === id);
  return row ? { id: row.id, createdAt: row.created_at } : null;
}

/**
 * Ajoute une recette cuisinée puis supprime les plus anciennes au-delà de 200.
 * @param recipe recette cuisinée (doses réellement utilisées)
 * @param cookedAt date de cuisson
 * @returns identifiant créé
 */
export async function insert(recipe: CookedRecipe, cookedAt: string): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO recipe_history (title, servings, prep_time_minutes, marinade_minutes, cooking_minutes, total_time_minutes, urgency_score, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      recipe.title,
      recipe.servings,
      recipe.prepTimeMinutes,
      recipe.marinadeMinutes,
      recipe.cookingMinutes,
      recipe.totalTimeMinutes,
      recipe.urgencyScore,
      JSON.stringify(recipe.ingredients),
      JSON.stringify(recipe.steps),
      cookedAt,
    ],
  );
  await db.runAsync(
    'DELETE FROM recipe_history WHERE id NOT IN (SELECT id FROM recipe_history ORDER BY created_at DESC, id DESC LIMIT ?)',
    [LIMITS.historyMax],
  );
  return result.lastInsertRowId;
}

/**
 * Change la date de dernière cuisson.
 * @param id identifiant
 * @param date nouvelle date
 */
export async function setDate(id: number, date: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE recipe_history SET created_at = ? WHERE id = ?', [date, id]);
}

/**
 * Supprime une recette de l'historique.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recipe_history WHERE id = ?', [id]);
}
