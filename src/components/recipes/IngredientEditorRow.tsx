/**
 * Fichier : IngredientEditorRow.tsx
 * Rôle : ligne d'ingrédient du formulaire de recette : nom libre, quantité, unité,
 * produit de l'inventaire relié, suppression.
 */
import { StyleSheet, TextInput, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import type { IngredientDraft } from '@/types/Recipe';
import { IconButton } from '@/components/common/IconButton';
import { LinkedItemButton } from '@/components/recipes/LinkedItemButton';
import { QuantityUnitInput } from '@/components/common/QuantityUnitInput';

interface IngredientEditorRowProps {
  ingredient: IngredientDraft;
  linkedItem: PantryItem | null;
  onChange: (patch: Partial<IngredientDraft>) => void;
  onPickItem: () => void;
  onRemove: () => void;
}

/**
 * Ligne d'ingrédient modifiable.
 * @param props ingrédient, produit relié et actions
 * @returns élément
 */
export function IngredientEditorRow({ ingredient, linkedItem, onChange, onPickItem, onRemove }: IngredientEditorRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <TextInput
          value={ingredient.name}
          onChangeText={(name) => onChange({ name })}
          placeholder="Nom de l'ingrédient"
          placeholderTextColor={palette.textMuted}
          maxLength={LIMITS.nameMax}
          style={styles.name}
          accessibilityLabel="Nom de l'ingrédient"
        />
        <IconButton icon="trash-outline" label="Retirer l'ingrédient" color={palette.danger} size={20} onPress={onRemove} />
      </View>
      <QuantityUnitInput
        allowSpoons
        quantityText={ingredient.quantityText}
        unit={ingredient.unit}
        onChangeQuantity={(quantityText) => onChange({ quantityText })}
        onChangeUnit={(unit) => onChange({ unit })}
      />
      <LinkedItemButton item={linkedItem} onPress={onPickItem} />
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
    header: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    name: {
      flex: 1,
      borderBottomWidth: 1,
      borderBottomColor: palette.border,
      paddingVertical: 6,
      fontSize: 15,
      fontWeight: '600',
      color: palette.text,
    },
  });
}
