/**
 * Fichier : RecipeRepository.ts
 * Rôle : accès à la table saved_recipes (recettes favorites).
 * Les colonnes JSON sont revalidées à la lecture pour résister à une donnée corrompue.
 */
import { z } from 'zod';
import type { RecipeIngredient, SavedRecipe } from '@/types/Recipe';
import { nowIso } from '@/utils/DateUtils';
import { getDatabase } from '@/database/Database';

interface RecipeRow {
  id: number;
  title: string;
  prep_time_minutes: number | null;
  ingredients_json: string;
  steps_json: string;
  created_at: string;
}

const IngredientsSchema = z.array(
  z.object({
    itemId: z.number().nullable(),
    name: z.string(),
    quantityUsed: z.number(),
    unit: z.string(),
  }),
);
const StepsSchema = z.array(z.string());

/** Données d'une recette à sauvegarder. */
export type SavedRecipeInput = Omit<SavedRecipe, 'id' | 'createdAt'>;

/**
 * Lit une colonne JSON et la valide.
 * @param json texte JSON
 * @param schema schéma attendu
 * @returns valeur validée, ou tableau vide si invalide
 */
function parseJsonColumn<T>(json: string, schema: z.ZodType<T[]>): T[] {
  try {
    const result = schema.safeParse(JSON.parse(json));
    return result.success ? result.data : [];
  } catch {
    return [];
  }
}

/**
 * Convertit une ligne SQL en recette.
 * @param row ligne brute
 * @returns recette
 */
function mapRow(row: RecipeRow): SavedRecipe {
  return {
    id: row.id,
    title: row.title,
    prepTimeMinutes: row.prep_time_minutes,
    ingredients: parseJsonColumn<RecipeIngredient>(row.ingredients_json, IngredientsSchema),
    steps: parseJsonColumn<string>(row.steps_json, StepsSchema),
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
    'SELECT id, title, prep_time_minutes, ingredients_json, steps_json, created_at FROM saved_recipes ORDER BY created_at DESC',
  );
  return rows.map(mapRow);
}

/**
 * Vérifie si une recette du même titre existe déjà.
 * @param title titre
 * @returns vrai si déjà sauvegardée
 */
export async function existsByTitle(title: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM saved_recipes WHERE title = ? COLLATE NOCASE LIMIT 1',
    [title],
  );
  return row !== null;
}

/**
 * Sauvegarde une recette.
 * @param input recette validée
 * @returns identifiant créé
 */
export async function insert(input: SavedRecipeInput): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO saved_recipes (title, prep_time_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?)',
    [input.title, input.prepTimeMinutes, JSON.stringify(input.ingredients), JSON.stringify(input.steps), nowIso()],
  );
  return result.lastInsertRowId;
}

/**
 * Supprime une recette favorite.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM saved_recipes WHERE id = ?', [id]);
}
