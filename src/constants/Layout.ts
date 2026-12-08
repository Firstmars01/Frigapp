/**
 * Fichier : Layout.ts
 * Rôle : dimensions de mise en page partagées (colonne centrée, panneau de droite sur tablette).
 */

/** Largeur maximale d'une colonne de lecture : les lignes restent lisibles sur tablette. */
export const CONTENT_MAX_WIDTH = 720;

/** Largeur de la colonne de gauche d'un écran en deux colonnes. */
export const SIDE_COLUMN_WIDTH = 400;

/** Colonne centrée, pleine largeur sur téléphone, limitée sur tablette. */
export const CENTERED_COLUMN = { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' } as const;
