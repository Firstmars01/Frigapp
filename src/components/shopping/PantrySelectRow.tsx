/**
 * Fichier : PantrySelectRow.tsx
 * Rôle : ligne cochable d'un produit de l'inventaire dans la fenêtre "Depuis l'inventaire" ;
 * une fois cochée, elle affiche la quantité et l'unité à acheter.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Unit } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { describeStock } from '@/utils/Format';
import type { ShoppingSelection } from '@/utils/ShoppingSelection';
import { QuantityUnitInput } from '@/components/common/QuantityUnitInput';

interface PantrySelectRowProps {
  item: PantryItem;
  selection: ShoppingSelection | null;
  onToggle: () => void;
  onChange: (patch: { quantityText?: string; unit?: Unit }) => void;
}

/**
 * Ligne de produit cochable.
 * @param props produit, sélection éventuelle et actions
 * @returns élément
 */
export function PantrySelectRow({ item, selection, onToggle, onChange }: PantrySelectRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const selected = selection !== null;
  return (
    <View style={[styles.card, selected && styles.cardSelected]}>
      <Pressable
        style={styles.header}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={item.name}
      >
        <Ionicons name={selected ? 'checkbox' : 'square-outline'} size={22} color={selected ? palette.primary : palette.textMuted} />
        <View style={styles.texts}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{describeStock(item)}</Text>
        </View>
      </Pressable>
      {selection ? (
        <QuantityUnitInput
          quantityText={selection.quantityText}
          unit={selection.unit}
          onChangeQuantity={(quantityText) => onChange({ quantityText })}
          onChangeUnit={(unit) => onChange({ unit })}
        />
      ) : null}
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
    card: { gap: 8, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
    cardSelected: { borderColor: palette.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    texts: { flex: 1 },
    name: { fontSize: 15, fontWeight: '600', color: palette.text },
    meta: { fontSize: 12, color: palette.textMuted },
  });
}
