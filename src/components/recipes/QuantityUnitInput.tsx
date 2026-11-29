/**
 * Fichier : QuantityUnitInput.tsx
 * Rôle : saisie d'une quantité et choix de son unité (formulaires de recette et de cuisson).
 */
import { StyleSheet, TextInput, View } from 'react-native';
import { UNITS, type Unit } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { normalizeUnit } from '@/utils/UnitConversion';
import { ChipGroup, toChipOptions } from '@/components/common/ChipGroup';

const UNIT_OPTIONS = toChipOptions(UNITS);

interface QuantityUnitInputProps {
  quantityText: string;
  unit: string;
  onChangeQuantity: (text: string) => void;
  onChangeUnit: (unit: Unit) => void;
  placeholder?: string;
}

/**
 * Quantité + unité.
 * @param props valeurs et actions
 * @returns élément
 */
export function QuantityUnitInput({ quantityText, unit, onChangeQuantity, onChangeUnit, placeholder = 'Qté' }: QuantityUnitInputProps) {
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
        <ChipGroup options={UNIT_OPTIONS} selected={normalizeUnit(unit)} onSelect={onChangeUnit} scrollable />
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
