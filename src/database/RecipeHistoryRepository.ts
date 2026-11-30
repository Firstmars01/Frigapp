/**
 * Fichier : RecipeHistoryRepository.ts
 * Rôle : accès à la table recipe_history (toutes les recettes générées par l'IA, distinctes des
 * recettes enregistrées). Limitée aux 200 plus récentes. Colonnes JSON revalidées à la lecture.
 */
import { LIMITS } from '@/constants/Config';
import type { GeneratedRecipe, HistoryRecipe } from '@/types/Recipe';
import { nowIso } from '@/utils/DateUtils';
import { getDatabase } from '@/database/Database';
import { parseIngredientsJson, parseStepsJson } from '@/database/RecipeJson';

interface HistoryRow {
  id: number;
  title: string;
  servings: number;
  prep_time_minutes: number | null;
  total_time_minutes: number | null;
  urgency_score: number;
  ingredients_json: string;
  steps_json: string;
  created_at: string;
}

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
    totalTimeMinutes: row.total_time_minutes,
    urgencyScore: row.urgency_score,
    ingredients: parseIngredientsJson(row.ingredients_json),
    steps: parseStepsJson(row.steps_json),
    createdAt: row.created_at,
  };
}

/**
 * Liste l'historique, plus récentes d'abord.
 * @returns recettes générées
 */
export async function findAll(): Promise<HistoryRecipe[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<HistoryRow>(
    'SELECT id, title, servings, prep_time_minutes, total_time_minutes, urgency_score, ingredients_json, steps_json, created_at FROM recipe_history ORDER BY created_at DESC, id DESC',
  );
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
 * Ajoute des recettes générées puis supprime les plus anciennes au-delà de 200.
 * @param recipes recettes à mémoriser
 */
export async function insertMany(recipes: GeneratedRecipe[]): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const recipe of recipes) {
      await db.runAsync(
        'INSERT INTO recipe_history (title, servings, prep_time_minutes, total_time_minutes, urgency_score, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          recipe.title,
          recipe.servings,
          recipe.prepTimeMinutes,
          recipe.totalTimeMinutes,
          recipe.urgencyScore,
          JSON.stringify(recipe.ingredientsUsed),
          JSON.stringify(recipe.steps),
          nowIso(),
        ],
      );
    }
    await db.runAsync(
      'DELETE FROM recipe_history WHERE id NOT IN (SELECT id FROM recipe_history ORDER BY created_at DESC, id DESC LIMIT ?)',
      [LIMITS.historyMax],
    );
  });
}

/**
 * Supprime une recette de l'historique.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recipe_history WHERE id = ?', [id]);
}
