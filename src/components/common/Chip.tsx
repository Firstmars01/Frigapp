/**
 * Fichier : Chip.tsx
 * Rôle : pastille sélectionnable (filtres, choix de zone, d'unité, de durée...).
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { IconName } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
}

/**
 * Pastille sélectionnable.
 * @param props libellé, état, action, icône
 * @returns élément pastille
 */
export function Chip({ label, selected, onPress, icon }: ChipProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const color = selected ? palette.primaryText : palette.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      {icon ? <Ionicons name={icon} size={14} color={color} /> : null}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Crée les styles de la pastille.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 7,
      paddingHorizontal: 12,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    selected: { backgroundColor: palette.primary, borderColor: palette.primary },
    label: { fontSize: 13, fontWeight: '500' },
  });
}
