/**
 * Fichier : RecipeRepository.ts
 * Rôle : accès à la table saved_recipes (recettes enregistrées : favoris IA et recettes manuelles).
 * Les colonnes JSON sont revalidées à la lecture pour résister à une donnée corrompue.
 */
import type { SavedRecipe, SavedRecipeInput } from '@/types/Recipe';
import { nowIso } from '@/utils/DateUtils';
import { hasSameTitle, type TitleEntry } from '@/utils/TitleMatching';
import { getDatabase } from '@/database/Database';
import { parseIngredientsJson, parseStepsJson } from '@/database/RecipeJson';

interface RecipeRow {
  id: number;
  title: string;
  servings: number;
  prep_time_minutes: number | null;
  marinade_minutes: number | null;
  cooking_minutes: number | null;
  total_time_minutes: number | null;
  ingredients_json: string;
  steps_json: string;
  created_at: string;
}

export type { SavedRecipeInput };

/**
 * Convertit une ligne SQL en recette.
 * @param row ligne brute
 * @returns recette
 */
function mapRow(row: RecipeRow): SavedRecipe {
  return {
    id: row.id,
    title: row.title,
    servings: row.servings,
    prepTimeMinutes: row.prep_time_minutes,
    marinadeMinutes: row.marinade_minutes,
    cookingMinutes: row.cooking_minutes,
    totalTimeMinutes: row.total_time_minutes,
    ingredients: parseIngredientsJson(row.ingredients_json),
    steps: parseStepsJson(row.steps_json),
    createdAt: row.created_at,
  };
}

/**
 * Liste les recettes favorites, plus récentes d'abord.
 * @returns recettes
 */
export async function findAll(): Promise<SavedRecipe[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RecipeRow>(
    'SELECT id, title, servings, prep_time_minutes, marinade_minutes, cooking_minutes, total_time_minutes, ingredients_json, steps_json, created_at FROM saved_recipes ORDER BY created_at DESC',
  );
  return rows.map(mapRow);
}

/**
 * Vérifie si une recette du même titre existe déjà (comparaison sans accents ni majuscules,
 * faite en JavaScript car COLLATE NOCASE de SQLite ignore les lettres accentuées).
 * @param title titre
 * @param excludeId recette à ignorer (celle en cours de modification)
 * @returns vrai si déjà sauvegardée
 */
export async function existsByTitle(title: string, excludeId: number | null = null): Promise<boolean> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TitleEntry>('SELECT id, title FROM saved_recipes');
  return hasSameTitle(rows, title, excludeId);
}

/**
 * Sauvegarde une recette.
 * @param input recette validée
 * @returns identifiant créé
 */
export async function insert(input: SavedRecipeInput): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO saved_recipes (title, servings, prep_time_minutes, marinade_minutes, cooking_minutes, total_time_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      input.title,
      input.servings,
      input.prepTimeMinutes,
      input.marinadeMinutes,
      input.cookingMinutes,
      input.totalTimeMinutes,
      JSON.stringify(input.ingredients),
      JSON.stringify(input.steps),
      nowIso(),
    ],
  );
  return result.lastInsertRowId;
}

/**
 * Modifie une recette enregistrée (requête préparée).
 * @param id identifiant
 * @param input recette validée
 */
export async function update(id: number, input: SavedRecipeInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE saved_recipes SET title = ?, servings = ?, prep_time_minutes = ?, marinade_minutes = ?, cooking_minutes = ?, total_time_minutes = ?, ingredients_json = ?, steps_json = ? WHERE id = ?',
    [
      input.title,
      input.servings,
      input.prepTimeMinutes,
      input.marinadeMinutes,
      input.cookingMinutes,
      input.totalTimeMinutes,
      JSON.stringify(input.ingredients),
      JSON.stringify(input.steps),
      id,
    ],
  );
}

/**
 * Supprime une recette favorite.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM saved_recipes WHERE id = ?', [id]);
}
