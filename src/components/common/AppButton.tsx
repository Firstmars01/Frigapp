/**
 * Fichier : AppButton.tsx
 * Rôle : bouton standard de l'application (variantes, icône, état de chargement).
 */
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import type { IconName } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
}

/**
 * Renvoie les couleurs de fond et de texte d'une variante.
 * @param palette palette courante
 * @param variant variante
 * @returns couleurs
 */
function variantColors(palette: Palette, variant: Variant): { background: string; text: string; border: string } {
  switch (variant) {
    case 'primary':
      return { background: palette.primary, text: palette.primaryText, border: palette.primary };
    case 'danger':
      return { background: 'transparent', text: palette.danger, border: palette.danger };
    case 'ghost':
      return { background: 'transparent', text: palette.textMuted, border: 'transparent' };
    default:
      return { background: palette.surfaceAlt, text: palette.text, border: palette.border };
  }
}

/**
 * Bouton avec libellé et icône facultative.
 * @param props libellé, action, icône, variante, états
 * @returns élément bouton
 */
export function AppButton({ label, onPress, icon, variant = 'secondary', disabled = false, loading = false }: AppButtonProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const colors = variantColors(palette, variant);
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.background, borderColor: colors.border },
        (pressed || inactive) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} size="small" />
      ) : icon ? (
        <Ionicons name={icon} size={18} color={colors.text} />
      ) : null}
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Crée les styles du bouton.
 * @returns styles
 */
function createStyles(_palette: Palette) {
  return StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 1,
    },
    dimmed: { opacity: 0.6 },
    label: { fontSize: 15, fontWeight: '600' },
  });
}
