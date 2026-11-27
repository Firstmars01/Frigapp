/**
 * Fichier : PantryItemRow.tsx
 * Rôle : ligne d'un article de l'inventaire (badge, quantité +/-, édition, suppression,
 * ajout aux courses quand l'article est épuisé et grisé).
 */
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_ICONS } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { formatDateFr } from '@/utils/DateUtils';
import { IconButton } from '@/components/common/IconButton';
import { ExpiryBadge } from '@/components/inventory/ExpiryBadge';
import { QuantityStepper } from '@/components/inventory/QuantityStepper';

interface PantryItemRowProps {
  item: PantryItem;
  onIncrement: () => void;
  onDecrement: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAddToShopping: () => void;
}

/**
 * Ligne d'article.
 * @param props article et actions
 * @returns élément
 */
export function PantryItemRow({ item, onIncrement, onDecrement, onEdit, onDelete, onAddToShopping }: PantryItemRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const isEmpty = !item.isPermanent && item.quantity <= 0;
  const meta = [item.category, item.expiryDate ? formatDateFr(item.expiryDate) : null].filter(Boolean).join(' · ');

  return (
    <View style={[styles.row, isEmpty && styles.empty]}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.thumb} accessibilityIgnoresInvertColors />
      ) : (
        <View style={styles.iconBox}>
          <Ionicons name={CATEGORY_ICONS[item.category]} size={22} color={palette.primary} />
        </View>
      )}

      <Pressable style={styles.info} onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Modifier ${item.name}`}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.meta} numberOfLines={1}>{meta}</Text>
        <ExpiryBadge item={item} />
      </Pressable>

      <View style={styles.actions}>
        {item.isPermanent ? (
          <Ionicons name="infinite-outline" size={22} color={palette.textMuted} accessibilityLabel="Toujours en stock" />
        ) : (
          <QuantityStepper quantity={item.quantity} unit={item.unit} onDecrement={onDecrement} onIncrement={onIncrement} />
        )}
        <View style={styles.iconRow}>
          {isEmpty ? <IconButton icon="cart-outline" label="Ajouter à la liste de courses" onPress={onAddToShopping} color={palette.primary} /> : null}
          <IconButton icon="trash-outline" label={`Supprimer ${item.name}`} onPress={onDelete} color={palette.danger} size={20} />
        </View>
      </View>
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
      gap: 12,
      padding: 12,
      backgroundColor: palette.surface,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: palette.border,
    },
    empty: { opacity: 0.55 },
    thumb: { width: 48, height: 48, borderRadius: 10, backgroundColor: palette.surfaceAlt },
    iconBox: {
      width: 48,
      height: 48,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: palette.surfaceAlt,
    },
    info: { flex: 1, gap: 4 },
    name: { fontSize: 15, fontWeight: '600', color: palette.text },
    meta: { fontSize: 12, color: palette.textMuted },
    actions: { alignItems: 'flex-end', gap: 2 },
    iconRow: { flexDirection: 'row', alignItems: 'center' },
  });
}
