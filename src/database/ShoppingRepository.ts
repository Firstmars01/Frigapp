/**
 * Fichier : ShoppingRepository.ts
 * Rôle : accès à la table shopping_items (liste de courses).
 */
import type { Category, Unit } from '@/constants/Categories';
import type { ShoppingItem, ShoppingItemInput } from '@/types/Shopping';
import { nowIso } from '@/utils/DateUtils';
import { getDatabase } from '@/database/Database';

interface ShoppingRow {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  is_checked: number;
  pantry_item_id: number | null;
  created_at: string;
}

const SELECT_COLUMNS =
  'SELECT id, name, quantity, unit, category, is_checked, pantry_item_id, created_at FROM shopping_items';

/**
 * Convertit une ligne SQL en objet métier.
 * @param row ligne brute
 * @returns ligne de courses
 */
function mapRow(row: ShoppingRow): ShoppingItem {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    unit: row.unit as Unit,
    category: row.category as Category,
    isChecked: row.is_checked === 1,
    pantryItemId: row.pantry_item_id,
    createdAt: row.created_at,
  };
}

/**
 * Liste la liste de courses (non cochés d'abord).
 * @returns lignes
 */
export async function findAll(): Promise<ShoppingItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ShoppingRow>(`${SELECT_COLUMNS} ORDER BY is_checked, created_at DESC`);
  return rows.map(mapRow);
}

/**
 * Liste uniquement les lignes cochées.
 * @returns lignes cochées
 */
export async function findChecked(): Promise<ShoppingItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ShoppingRow>(`${SELECT_COLUMNS} WHERE is_checked = 1`);
  return rows.map(mapRow);
}

/**
 * Vérifie si un produit non coché du même nom est déjà dans la liste.
 * @param name nom du produit
 * @returns vrai si déjà présent
 */
export async function existsPendingByName(name: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM shopping_items WHERE name = ? COLLATE NOCASE AND is_checked = 0 LIMIT 1',
    [name],
  );
  return row !== null;
}

/**
 * Ajoute une ligne.
 * @param input données validées
 * @returns identifiant créé
 */
export async function insert(input: ShoppingItemInput): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT INTO shopping_items (name, quantity, unit, category, is_checked, pantry_item_id, created_at) VALUES (?, ?, ?, ?, 0, ?, ?)',
    [input.name, input.quantity, input.unit, input.category, input.pantryItemId, nowIso()],
  );
  return result.lastInsertRowId;
}

/**
 * Coche ou décoche une ligne.
 * @param id identifiant
 * @param checked nouvel état
 */
export async function setChecked(id: number, checked: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE shopping_items SET is_checked = ? WHERE id = ?', [checked ? 1 : 0, id]);
}

/**
 * Supprime une ligne.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM shopping_items WHERE id = ?', [id]);
}
