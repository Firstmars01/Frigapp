/**
 * Fichier : OpenFoodFactsService.ts
 * Rôle : recherche d'un produit par code-barres dans la base publique Open Food Facts (gratuite, sans clé).
 */
import type { Category } from '@/constants/Categories';
import { APP_USER_AGENT, LIMITS, OFF_BASE_URL, TIMEOUTS } from '@/constants/Config';
import { UserFacingError, ValidationError } from '@/utils/Errors';
import { fetchWithTimeout, readJsonSafely } from '@/utils/Http';
import { isSafeImageUrl, isValidBarcode, sanitizeText } from '@/utils/Sanitize';

/** Informations utiles extraites d'Open Food Facts. */
export interface ProductInfo {
  name: string;
  suggestedCategory: Category;
  imageUrl: string | null;
}

interface OffProduct {
  product_name_fr?: unknown;
  product_name?: unknown;
  generic_name_fr?: unknown;
  image_front_small_url?: unknown;
  image_url?: unknown;
  categories_tags?: unknown;
}

const FIELDS = 'product_name,product_name_fr,generic_name_fr,image_front_small_url,image_url,categories_tags';

/**
 * Déduit une zone de stockage à partir des catégories Open Food Facts.
 * @param tags catégories du produit
 * @returns zone suggérée
 */
function suggestCategory(tags: unknown): Category {
  const text = Array.isArray(tags) ? tags.filter((t) => typeof t === 'string').join(' ').toLowerCase() : '';
  if (/frozen|surgel/.test(text)) return 'Congélateur';
  if (/spice|condiment|sauce|season|herb|salt|pepper|vinegar|oils/.test(text)) return 'Épices & Condiments';
  if (/dair|chees|yogurt|meat|fish|seafood|fresh|egg|butter|cream|ham|charcut/.test(text)) return 'Frigo';
  return 'Placard';
}

/**
 * Cherche un produit par code-barres.
 * @param barcode code EAN/UPC (8 à 14 chiffres)
 * @returns produit trouvé, ou null si inconnu
 * @throws UserFacingError si le service est injoignable
 */
export async function lookupProduct(barcode: string): Promise<ProductInfo | null> {
  if (!isValidBarcode(barcode)) throw new ValidationError('Code-barres invalide.');
  const url = `${OFF_BASE_URL}/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`;
  const response = await fetchWithTimeout(
    url,
    { method: 'GET', headers: { 'User-Agent': APP_USER_AGENT, Accept: 'application/json' } },
    TIMEOUTS.short,
  );
  if (response.status === 404) return null;
  if (!response.ok) throw new UserFacingError('Open Food Facts est indisponible pour le moment.');

  const body = (await readJsonSafely(response)) as { status?: unknown; product?: OffProduct } | null;
  if (!body || body.status !== 1 || !body.product) return null;

  const product = body.product;
  const name = sanitizeText(product.product_name_fr || product.product_name || product.generic_name_fr, LIMITS.nameMax);
  if (!name) return null;

  const imageUrl = [product.image_front_small_url, product.image_url].find(isSafeImageUrl) ?? null;
  return { name, suggestedCategory: suggestCategory(product.categories_tags), imageUrl };
}
