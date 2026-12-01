/**
 * Fichier : MustUseRow.tsx
 * Rôle : ligne d'un produit imposé dans les filtres : nom, stock, quantité à utiliser
 * (dans l'unité du produit, vide = libre) et bouton pour le retirer.
 */
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { describeStock } from '@/utils/Format';
import { IconButton } from '@/components/common/IconButton';

interface MustUseRowProps {
  name: string;
  item: PantryItem | null;
  quantityText: string;
  onChangeQuantity: (text: string) => void;
  onRemove: () => void;
}

/**
 * Produit imposé avec sa quantité.
 * @param props produit, quantité et actions
 * @returns élément
 */
export function MustUseRow({ name, item, quantityText, onChangeQuantity, onRemove }: MustUseRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.name}>{name}</Text>
        {item ? <Text style={styles.meta}>{describeStock(item)}</Text> : null}
      </View>
      <TextInput
        value={quantityText}
        onChangeText={onChangeQuantity}
        keyboardType="decimal-pad"
        maxLength={10}
        placeholder="libre"
        placeholderTextColor={palette.textMuted}
        selectTextOnFocus
        style={styles.input}
        accessibilityLabel={`Quantité de ${name}`}
      />
      <Text style={styles.unit}>{item?.unit ?? ''}</Text>
      <IconButton icon="close-circle-outline" label={`Retirer ${name}`} color={palette.danger} size={20} onPress={onRemove} />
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
      gap: 8,
      padding: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: palette.primary,
      backgroundColor: palette.surface,
    },
    texts: { flex: 1 },
    name: { fontSize: 15, fontWeight: '600', color: palette.text },
    meta: { fontSize: 12, color: palette.textMuted },
    input: {
      width: 70,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 6,
      fontSize: 15,
      color: palette.text,
      textAlign: 'right',
    },
    unit: { fontSize: 13, color: palette.textMuted, minWidth: 34 },
  });
}
