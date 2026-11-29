/**
 * Fichier : LinkedItemButton.tsx
 * Rôle : affiche le produit de l'inventaire relié à un ingrédient ; un appui ouvre le choix.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { formatQuantity } from '@/utils/Format';

interface LinkedItemButtonProps {
  item: PantryItem | null;
  onPress: () => void;
}

/**
 * Décrit un produit en stock (zone et quantité restante).
 * @param item produit
 * @returns texte, ex : "Frigo - 500 g"
 */
export function describeItem(item: PantryItem): string {
  const stock = item.isPermanent ? 'permanent' : `${formatQuantity(item.quantity)} ${item.unit}`;
  return `${item.category} - ${stock}`;
}

/**
 * Bouton du produit relié.
 * @param props produit relié (ou null) et action
 * @returns élément
 */
export function LinkedItemButton({ item, onPress }: LinkedItemButtonProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const color = item ? palette.primary : palette.danger;
  return (
    <Pressable style={styles.button} onPress={onPress} accessibilityRole="button" accessibilityLabel="Changer le produit relié">
      <Ionicons name={item ? 'link-outline' : 'help-circle-outline'} size={16} color={color} />
      <Text style={[styles.text, { color }]} numberOfLines={1}>
        {item ? `${item.name} (${describeItem(item)})` : "Pas relié à l'inventaire"}
      </Text>
      <Ionicons name="chevron-forward" size={14} color={palette.textMuted} />
    </Pressable>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: 8,
      backgroundColor: palette.surfaceAlt,
    },
    text: { flex: 1, fontSize: 13 },
  });
}
