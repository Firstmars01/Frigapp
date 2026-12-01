/**
 * Fichier : BackupSchema.ts
 * Rôle : format du fichier de sauvegarde JSON et schéma de validation strict appliqué à l'import
 * (un fichier importé est une entrée non fiable).
 */
import { z } from 'zod';
import { LIMITS } from '@/constants/Config';

export const BACKUP_APP_ID = 'frigapp';
export const BACKUP_VERSION = 1;

const PantryEntry = z.object({
  name: z.string().max(500),
  category: z.string().max(50),
  quantity: z.number(),
  unit: z.string().max(20),
  expiry_date: z.string().max(10).nullable().optional(),
  is_permanent: z.union([z.number(), z.boolean()]).optional(),
  barcode: z.string().max(20).nullable().optional(),
  image_url: z.string().max(500).nullable().optional(),
});

const RecipeEntry = z.object({
  title: z.string().max(500),
  prep_time_minutes: z.number().nullable().optional(),
  total_time_minutes: z.number().nullable().optional(),
  marinade_minutes: z.number().nullable().optional(),
  cooking_minutes: z.number().nullable().optional(),
  servings: z.number().optional(),
  ingredients: z
    .array(z.object({ name: z.string().max(500), quantity_used: z.number(), unit: z.string().max(20) }))
    .max(100),
  steps: z.array(z.string().max(2000)).max(100),
});

const ShoppingEntry = z.object({
  name: z.string().max(500),
  quantity: z.number(),
  unit: z.string().max(20),
  category: z.string().max(50),
});

export const BackupSchema = z.object({
  app: z.literal(BACKUP_APP_ID),
  version: z.number().int(),
  exported_at: z.string().optional(),
  pantry_items: z.array(PantryEntry).max(LIMITS.importMaxRows),
  saved_recipes: z.array(RecipeEntry).max(LIMITS.importMaxRows),
  shopping_items: z.array(ShoppingEntry).max(LIMITS.importMaxRows).default([]),
});

export type BackupFile = z.infer<typeof BackupSchema>;
export type BackupPantryEntry = z.infer<typeof PantryEntry>;
export type BackupRecipeEntry = z.infer<typeof RecipeEntry>;
export type BackupShoppingEntry = z.infer<typeof ShoppingEntry>;
