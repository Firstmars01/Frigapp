/**
 * Fichier : QuantityUnitInput.tsx
 * Rôle : saisie d'une quantité et choix de son unité (recettes, cuisson, courses).
 */
import { StyleSheet, TextInput, View } from 'react-native';
import { UNITS } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { normalizeRecipeUnit, RECIPE_UNITS, type RecipeUnit } from '@/utils/UnitConversion';
import { ChipGroup, toChipOptions } from '@/components/common/ChipGroup';

const INVENTORY_UNIT_OPTIONS = toChipOptions<RecipeUnit>(UNITS);
const RECIPE_UNIT_OPTIONS = toChipOptions<RecipeUnit>(RECIPE_UNITS);

interface QuantityUnitInputProps {
  quantityText: string;
  unit: string;
  onChangeQuantity: (text: string) => void;
  onChangeUnit: (unit: RecipeUnit) => void;
  placeholder?: string;
  // Vrai dans les recettes : propose aussi les cuillères (c. à c., c. à s.)
  allowSpoons?: boolean;
}

/**
 * Quantité + unité.
 * @param props valeurs et actions
 * @returns élément
 */
export function QuantityUnitInput({ quantityText, unit, onChangeQuantity, onChangeUnit, placeholder = 'Qté', allowSpoons = false }: QuantityUnitInputProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <TextInput
        value={quantityText}
        onChangeText={onChangeQuantity}
        keyboardType="decimal-pad"
        maxLength={10}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        selectTextOnFocus
        style={styles.input}
        accessibilityLabel="Quantité"
      />
      <View style={styles.units}>
        <ChipGroup options={allowSpoons ? RECIPE_UNIT_OPTIONS : INVENTORY_UNIT_OPTIONS} selected={normalizeRecipeUnit(unit)} onSelect={onChangeUnit} scrollable />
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
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    input: {
      width: 72,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 15,
      color: palette.text,
      backgroundColor: palette.surface,
    },
    units: { flex: 1 },
  });
}
