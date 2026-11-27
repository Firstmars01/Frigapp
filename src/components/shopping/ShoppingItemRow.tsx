/**
 * Fichier : ShoppingItemRow.tsx
 * Rôle : ligne de la liste de courses (case à cocher, quantité, suppression).
 */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { ShoppingItem } from '@/types/Shopping';
import { formatQuantity } from '@/utils/Format';
import { IconButton } from '@/components/common/IconButton';

interface ShoppingItemRowProps {
  item: ShoppingItem;
  onToggle: () => void;
  onDelete: () => void;
}

/**
 * Ligne de courses.
 * @param props ligne et actions
 * @returns élément
 */
export function ShoppingItemRow({ item, onToggle, onDelete }: ShoppingItemRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Pressable
        style={styles.main}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.isChecked }}
        accessibilityLabel={item.name}
      >
        <IconButton icon={item.isChecked ? 'checkbox' : 'square-outline'} label="Cocher" color={palette.primary} onPress={onToggle} />
        <View style={styles.texts}>
          <Text style={[styles.name, item.isChecked && styles.checked]}>{item.name}</Text>
          <Text style={styles.meta}>
            {formatQuantity(item.quantity)} {item.unit} · {item.category}
          </Text>
        </View>
      </Pressable>
      <IconButton icon="trash-outline" label={`Supprimer ${item.name}`} color={palette.danger} size={20} onPress={onDelete} />
    </View>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: palette.border,
      backgroundColor: palette.surface,
    },
    main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    texts: { flex: 1 },
    name: { fontSize: 15, fontWeight: '600', color: palette.text },
    checked: { textDecorationLine: 'line-through', color: palette.textMuted },
    meta: { fontSize: 12, color: palette.textMuted },
  });
}
