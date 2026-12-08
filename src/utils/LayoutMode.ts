/**
 * Fichier : LayoutMode.ts
 * Rôle : choix de la mise en page selon la taille de l'écran en dp : tablette (plus petit côté
 * de 600 dp ou plus) et deux colonnes (largeur de 840 dp ou plus, sur tablette uniquement).
 */

/** Plus petit côté à partir duquel l'appareil est une tablette (norme Android). */
export const TABLET_MIN_SIDE_DP = 600;
/** Largeur à partir de laquelle deux colonnes tiennent confortablement. */
export const TWO_COLUMNS_MIN_WIDTH_DP = 840;

/** Mise en page à appliquer. */
export interface LayoutMode {
  isTablet: boolean;
  twoColumns: boolean;
}

/**
 * Calcule la mise en page.
 * @param width largeur actuelle de la fenêtre (dp)
 * @param height hauteur actuelle de la fenêtre (dp)
 * @returns mode tablette et deux colonnes
 */
export function getLayoutMode(width: number, height: number): LayoutMode {
  const isTablet = Math.min(width, height) >= TABLET_MIN_SIDE_DP;
  return { isTablet, twoColumns: isTablet && width >= TWO_COLUMNS_MIN_WIDTH_DP };
}
