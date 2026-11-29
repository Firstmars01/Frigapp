/**
 * Fichier : RecipeRepository.ts
 * Rôle : accès à la table saved_recipes (recettes enregistrées : favoris IA et recettes manuelles).
 * Les colonnes JSON sont revalidées à la lecture pour résister à une donnée corrompue.
 */
import { z } from 'zod';
import type { RecipeIngredient, SavedRecipe, SavedRecipeInput } from '@/types/Recipe';
import { nowIso } from '@/utils/DateUtils';
import { hasSameTitle, type TitleEntry } from '@/utils/TitleMatching';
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

export type { SavedRecipeInput };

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
    'INSERT INTO saved_recipes (title, prep_time_minutes, ingredients_json, steps_json, created_at) VALUES (?, ?, ?, ?, ?)',
    [input.title, input.prepTimeMinutes, JSON.stringify(input.ingredients), JSON.stringify(input.steps), nowIso()],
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
    'UPDATE saved_recipes SET title = ?, prep_time_minutes = ?, ingredients_json = ?, steps_json = ? WHERE id = ?',
    [input.title, input.prepTimeMinutes, JSON.stringify(input.ingredients), JSON.stringify(input.steps), id],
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
