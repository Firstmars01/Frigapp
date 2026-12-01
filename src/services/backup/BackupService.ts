/**
 * Fichier : BackupService.ts
 * Rôle : export de toutes les données locales en fichier JSON (partagé via Android),
 * et import avec fusion. La clé API n'est jamais exportée.
 */
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { LIMITS } from '@/constants/Config';
import { runInTransaction } from '@/database/Database';
import * as PantryRepository from '@/database/PantryRepository';
import * as RecipeRepository from '@/database/RecipeRepository';
import * as ShoppingRepository from '@/database/ShoppingRepository';
import { nowIso, toIsoDate } from '@/utils/DateUtils';
import { UserFacingError } from '@/utils/Errors';
import { refreshSilently } from '@/services/NotificationService';
import { BACKUP_APP_ID, BACKUP_VERSION, BackupSchema, type BackupFile } from '@/services/backup/BackupSchema';
import { mergePantry, mergeRecipes, mergeShopping, type ImportSummary } from '@/services/backup/BackupMerge';

/**
 * Rassemble toutes les données dans le format de sauvegarde.
 * @returns contenu de la sauvegarde
 */
async function buildBackup(): Promise<BackupFile> {
  const [items, recipes, shopping] = await Promise.all([
    PantryRepository.findAll(),
    RecipeRepository.findAll(),
    ShoppingRepository.findAll(),
  ]);
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exported_at: nowIso(),
    pantry_items: items.map((i) => ({
      name: i.name,
      category: i.category,
      quantity: i.quantity,
      unit: i.unit,
      expiry_date: i.expiryDate,
      is_permanent: i.isPermanent ? 1 : 0,
      barcode: i.barcode,
      image_url: i.imageUrl,
    })),
    saved_recipes: recipes.map((r) => ({
      title: r.title,
      prep_time_minutes: r.prepTimeMinutes,
      total_time_minutes: r.totalTimeMinutes,
      marinade_minutes: r.marinadeMinutes,
      cooking_minutes: r.cookingMinutes,
      servings: r.servings,
      ingredients: r.ingredients.map((i) => ({ name: i.name, quantity_used: i.quantityUsed, unit: i.unit })),
      steps: r.steps,
    })),
    shopping_items: shopping.map((s) => ({ name: s.name, quantity: s.quantity, unit: s.unit, category: s.category })),
  };
}

/**
 * Crée le fichier de sauvegarde et ouvre le menu de partage Android
 * (Drive, e-mail, stockage du téléphone...).
 */
export async function exportBackup(): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    throw new UserFacingError("Le partage de fichiers n'est pas disponible sur cet appareil.");
  }
  const file = new File(Paths.cache, `frigapp-sauvegarde-${toIsoDate(new Date())}.json`);
  if (file.exists) await file.delete();
  await file.create();
  await file.write(JSON.stringify(await buildBackup(), null, 2));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Exporter la sauvegarde Frigapp' });
}

/**
 * Lit et valide un fichier choisi par l'utilisateur.
 * @param uri adresse locale du fichier copié en cache
 * @param size taille annoncée
 * @returns sauvegarde validée
 */
async function readBackupFile(uri: string, size: number | undefined): Promise<BackupFile> {
  if (size !== undefined && size > LIMITS.importMaxBytes) {
    throw new UserFacingError('Fichier trop volumineux (5 Mo maximum).');
  }
  const text = await new File(uri).text();
  if (text.length > LIMITS.importMaxBytes) throw new UserFacingError('Fichier trop volumineux (5 Mo maximum).');

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new UserFacingError("Ce fichier n'est pas un JSON valide.");
  }
  const parsed = BackupSchema.safeParse(json);
  if (!parsed.success) throw new UserFacingError("Ce fichier n'est pas une sauvegarde Frigapp valide.");
  return parsed.data;
}

/**
 * Importe une sauvegarde et la fusionne avec les données existantes (tout ou rien).
 * @returns compteurs, ou null si l'utilisateur a annulé
 */
export async function importBackup(): Promise<ImportSummary | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'application/octet-stream'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = picked.canceled ? undefined : picked.assets?.[0];
  if (!asset) return null;

  const backup = await readBackupFile(asset.uri, asset.size ?? undefined);
  const summary: ImportSummary = { pantryAdded: 0, recipesAdded: 0, shoppingAdded: 0, ignored: 0 };
  await runInTransaction(async () => {
    await mergePantry(backup.pantry_items, summary);
    await mergeRecipes(backup.saved_recipes, summary);
    await mergeShopping(backup.shopping_items, summary);
  });
  await refreshSilently();
  return summary;
}
