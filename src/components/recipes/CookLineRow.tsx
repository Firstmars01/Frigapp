/**
 * Fichier : CookLineRow.tsx
 * Rôle : une ligne de la fenêtre "Cuisiné (ajuster)" : ingrédient, produit relié,
 * quantité utilisée, unité, et bouton pour retirer la ligne.
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Unit } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import type { CookLine } from '@/utils/CookPlan';
import { IconButton } from '@/components/common/IconButton';
import { LinkedItemButton } from '@/components/recipes/LinkedItemButton';
import { QuantityUnitInput } from '@/components/recipes/QuantityUnitInput';

interface CookLineRowProps {
  line: CookLine;
  item: PantryItem | null;
  onChange: (patch: Partial<CookLine>) => void;
  onPickItem: () => void;
  onRemove: () => void;
}

/**
 * Ligne de cuisson modifiable.
 * @param props ligne, produit relié et actions
 * @returns élément
 */
export function CookLineRow({ line, item, onChange, onPickItem, onRemove }: CookLineRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.name}>{line.name}</Text>
        <IconButton icon="trash-outline" label={`Retirer ${line.name}`} color={palette.danger} size={20} onPress={onRemove} />
      </View>
      <LinkedItemButton item={item} onPress={onPickItem} />
      <QuantityUnitInput
        quantityText={line.quantityText}
        unit={line.unit}
        placeholder="0"
        onChangeQuantity={(quantityText) => onChange({ quantityText })}
        onChangeUnit={(unit: Unit) => onChange({ unit })}
      />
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
    card: { gap: 8, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    name: { flex: 1, fontSize: 15, fontWeight: '600', color: palette.text },
  });
}
