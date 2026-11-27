/**
 * Fichier : PantryRepository.ts
 * Rôle : accès à la table pantry_items (requêtes préparées uniquement).
 * Les données reçues ici sont déjà validées par la couche service.
 */
import type { Category, Unit } from '@/constants/Categories';
import type { PantryItem, PantryItemInput } from '@/types/Pantry';
import { nowIso } from '@/utils/DateUtils';
import { getDatabase } from '@/database/Database';

interface PantryRow {
  id: number;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  expiry_date: string | null;
  is_permanent: number;
  barcode: string | null;
  image_url: string | null;
  created_at: string;
}

const SELECT_COLUMNS =
  'SELECT id, name, category, quantity, unit, expiry_date, is_permanent, barcode, image_url, created_at FROM pantry_items';

// Tri : en stock d'abord, puis périssables par date la plus proche, puis nom
const DEFAULT_ORDER =
  'ORDER BY (quantity <= 0 AND is_permanent = 0), is_permanent, expiry_date IS NULL, expiry_date, name COLLATE NOCASE';

/**
 * Convertit une ligne SQL en objet métier.
 * @param row ligne brute
 * @returns article
 */
function mapRow(row: PantryRow): PantryItem {
  return {
    id: row.id,
    name: row.name,
    // Les contraintes CHECK garantissent ces valeurs
    category: row.category as Category,
    quantity: row.quantity,
    unit: row.unit as Unit,
    expiryDate: row.expiry_date,
    isPermanent: row.is_permanent === 1,
    barcode: row.barcode,
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

/**
 * Liste tous les articles.
 * @returns articles triés
 */
export async function findAll(): Promise<PantryItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PantryRow>(`${SELECT_COLUMNS} ${DEFAULT_ORDER}`);
  return rows.map(mapRow);
}

/**
 * Liste les articles utilisables en cuisine (en stock ou permanents).
 * @returns articles triés par date de péremption
 */
export async function findAvailableForRecipes(): Promise<PantryItem[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PantryRow>(
    `${SELECT_COLUMNS} WHERE quantity > 0 OR is_permanent = 1 ${DEFAULT_ORDER}`,
  );
  return rows.map(mapRow);
}

/**
 * Cherche un article par identifiant.
 * @param id identifiant
 * @returns article ou null
 */
export async function findById(id: number): Promise<PantryItem | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<PantryRow>(`${SELECT_COLUMNS} WHERE id = ?`, [id]);
  return row ? mapRow(row) : null;
}

/**
 * Cherche un doublon (même nom, zone et date) pour la fusion lors d'un import.
 * @param name nom
 * @param category zone
 * @param expiryDate date ou null
 * @returns vrai si un article identique existe
 */
export async function existsDuplicate(name: string, category: Category, expiryDate: string | null): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM pantry_items WHERE name = ? COLLATE NOCASE AND category = ? AND expiry_date IS ? LIMIT 1',
    [name, category, expiryDate],
  );
  return row !== null;
}

/**
 * Ajoute un article.
 * @param input données validées
 * @returns identifiant créé
 */
export async function insert(input: PantryItemInput): Promise<number> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT INTO pantry_items (name, category, quantity, unit, expiry_date, is_permanent, barcode, image_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.name,
      input.category,
      input.quantity,
      input.unit,
      input.expiryDate,
      input.isPermanent ? 1 : 0,
      input.barcode,
      input.imageUrl,
      nowIso(),
    ],
  );
  return result.lastInsertRowId;
}

/**
 * Met à jour tous les champs modifiables d'un article.
 * @param id identifiant
 * @param input données validées
 */
export async function update(id: number, input: PantryItemInput): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE pantry_items SET name = ?, category = ?, quantity = ?, unit = ?, expiry_date = ?,
     is_permanent = ?, barcode = ?, image_url = ? WHERE id = ?`,
    [
      input.name,
      input.category,
      input.quantity,
      input.unit,
      input.expiryDate,
      input.isPermanent ? 1 : 0,
      input.barcode,
      input.imageUrl,
      id,
    ],
  );
}

/**
 * Modifie uniquement la quantité.
 * @param id identifiant
 * @param quantity nouvelle quantité (>= 0)
 */
export async function updateQuantity(id: number, quantity: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE pantry_items SET quantity = ? WHERE id = ?', [quantity, id]);
}

/**
 * Supprime un article.
 * @param id identifiant
 */
export async function remove(id: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM pantry_items WHERE id = ?', [id]);
}
