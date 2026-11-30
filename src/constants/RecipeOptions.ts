/**
 * Fichier : RecipeOptions.ts
 * Rôle : options de génération des recettes (thèmes, difficulté, temps, ustensiles).
 * Ces libellés fixes sont les seuls ajoutés au message envoyé à l'IA (pas de texte libre).
 */

/** Thèmes proposés en pastilles. */
export const RECIPE_THEMES = ['viande', 'poisson', 'legumes', 'vegetarien', 'feculents'] as const;
export type RecipeTheme = (typeof RECIPE_THEMES)[number];
export const RECIPE_THEME_LABELS: Record<RecipeTheme, string> = {
  viande: 'Viande',
  poisson: 'Poisson',
  legumes: 'Légumes',
  vegetarien: 'Végétarien',
  feculents: 'Féculents',
};

/** Difficulté demandée. */
export type RecipeDifficulty = 'simple' | 'elaborate';

/** Temps : minutes maximum, 0 = peu importe, LONG_RECIPE = marinades et repos acceptés. */
export const LONG_RECIPE = -1;
export const TIME_CHOICES: { value: number; label: string }[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 120, label: '2 h' },
  { value: LONG_RECIPE, label: 'Long (marinade)' },
  { value: 0, label: 'Peu importe' },
];

/** Ustensiles que l'utilisateur peut cocher dans les Réglages. */
export const UTENSILS = [
  'four', 'micro-ondes', 'plaques', 'casserole', 'poele', 'cocotte',
  'wok', 'mixeur', 'robot', 'friteuse-air', 'autocuiseur', 'barbecue',
] as const;
export type Utensil = (typeof UTENSILS)[number];
export const UTENSIL_LABELS: Record<Utensil, string> = {
  four: 'Four',
  'micro-ondes': 'Micro-ondes',
  plaques: 'Plaques de cuisson',
  casserole: 'Casserole',
  poele: 'Poêle',
  cocotte: 'Cocotte',
  wok: 'Wok',
  mixeur: 'Mixeur',
  robot: 'Robot de cuisine',
  'friteuse-air': 'Friteuse à air',
  autocuiseur: 'Autocuiseur',
  barbecue: 'Barbecue',
};
