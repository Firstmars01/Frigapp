/**
 * Fichier : Sounds.ts
 * Rôle : emplacements de sons personnalisables (choisis par l'utilisateur depuis son téléphone),
 * formats acceptés et limites.
 */

/** Moments où un son peut être joué. */
export const SOUND_SLOTS = ['recipeStart', 'recipeCooked', 'productAdded', 'itemDeleted'] as const;
export type SoundSlot = (typeof SOUND_SLOTS)[number];

/** Formats acceptés (vérifiés sur le contenu réel du fichier, pas sur son nom). */
export const AUDIO_FORMATS = ['mp3', 'wav', 'ogg', 'm4a'] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];

/** Limites des sons personnels. */
export const SOUND_LIMITS = {
  maxBytes: 2 * 1024 * 1024,
  maxPlayMilliseconds: 5000,
} as const;

/** Libellés affichés dans les Réglages. */
export const SOUND_SLOT_LABELS: Record<SoundSlot, { label: string; description: string }> = {
  recipeStart: { label: 'Recette lancée', description: 'Appui sur « Générer », création ou sauvegarde d\'une recette.' },
  recipeCooked: { label: 'Recette cuisinée', description: 'Après « Cuisiné (rapide) » ou « Cuisiné (ajuster) ».' },
  productAdded: { label: 'Produit ajouté', description: 'Ajout manuel, scan, ajout groupé après photo, « Ranger » des courses.' },
  itemDeleted: { label: 'Suppression', description: "Suppression d'un produit, d'une recette, d'une ligne de courses ou de l'historique." },
};
