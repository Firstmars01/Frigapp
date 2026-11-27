/**
 * Fichier : Colors.ts
 * Rôle : palettes de couleurs claire et sombre (le thème suit automatiquement le téléphone).
 */

/** Ensemble des couleurs utilisées par l'interface. */
export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryText: string;
  danger: string;
  warning: string;
  success: string;
  neutral: string;
  overlay: string;
}

export const LightPalette: Palette = {
  background: '#F6F7F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF1EA',
  text: '#1B1F1A',
  textMuted: '#5F6B5C',
  border: '#D9DED4',
  primary: '#2E7D32',
  primaryText: '#FFFFFF',
  danger: '#C62828',
  warning: '#E68A00',
  success: '#2E7D32',
  neutral: '#8A938A',
  overlay: 'rgba(0,0,0,0.5)',
};

export const DarkPalette: Palette = {
  background: '#121512',
  surface: '#1C211C',
  surfaceAlt: '#252B25',
  text: '#ECF0E9',
  textMuted: '#A3AE9F',
  border: '#323A31',
  primary: '#66BB6A',
  primaryText: '#0E130E',
  danger: '#EF5350',
  warning: '#FFA726',
  success: '#66BB6A',
  neutral: '#7D877B',
  overlay: 'rgba(0,0,0,0.7)',
};
