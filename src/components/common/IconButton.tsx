/**
 * Fichier : IconButton.tsx
 * Rôle : bouton rond composé uniquement d'une icône (libellé fourni pour l'accessibilité).
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import type { IconName } from '@/constants/Categories';
import { usePalette } from '@/hooks/useTheme';

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  disabled?: boolean;
}

/**
 * Bouton icône.
 * @param props icône, libellé d'accessibilité, action, couleur, taille
 * @returns élément bouton
 */
export function IconButton({ icon, label, onPress, color, size = 22, disabled = false }: IconButtonProps) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={size} color={color ?? palette.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 6, borderRadius: 20 },
  dimmed: { opacity: 0.5 },
});
