/**
 * Fichier : QuantityStepper.tsx
 * Rôle : boutons - / + avec affichage de la quantité et de l'unité.
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { formatQuantity } from '@/utils/Format';
import { IconButton } from '@/components/common/IconButton';

interface QuantityStepperProps {
  quantity: number;
  unit: string;
  onDecrement: () => void;
  onIncrement: () => void;
}

/**
 * Sélecteur de quantité.
 * @param props quantité, unité, actions
 * @returns élément
 */
export function QuantityStepper({ quantity, unit, onDecrement, onIncrement }: QuantityStepperProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <IconButton icon="remove-circle-outline" label="Diminuer" onPress={onDecrement} disabled={quantity <= 0} color={palette.primary} />
      <Text style={styles.value}>
        {formatQuantity(quantity)} {unit}
      </Text>
      <IconButton icon="add-circle-outline" label="Augmenter" onPress={onIncrement} color={palette.primary} />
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
    row: { flexDirection: 'row', alignItems: 'center' },
    value: { minWidth: 56, textAlign: 'center', fontSize: 14, fontWeight: '600', color: palette.text },
  });
}
