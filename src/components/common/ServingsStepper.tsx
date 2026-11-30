/**
 * Fichier : ServingsStepper.tsx
 * Rôle : sélecteur "Pour X personnes" avec boutons moins / plus (1 à 12).
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { useThemedStyles } from '@/hooks/useTheme';
import { IconButton } from '@/components/common/IconButton';

interface ServingsStepperProps {
  value: number;
  onChange: (value: number) => void;
}

/**
 * Sélecteur du nombre de personnes.
 * @param props valeur et action
 * @returns élément
 */
export function ServingsStepper({ value, onChange }: ServingsStepperProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <IconButton
        icon="remove-circle-outline"
        label="Une personne de moins"
        disabled={value <= LIMITS.servingsMin}
        onPress={() => onChange(Math.max(LIMITS.servingsMin, value - 1))}
      />
      <Text style={styles.text}>
        Pour {value} personne{value > 1 ? 's' : ''}
      </Text>
      <IconButton
        icon="add-circle-outline"
        label="Une personne de plus"
        disabled={value >= LIMITS.servingsMax}
        onPress={() => onChange(Math.min(LIMITS.servingsMax, value + 1))}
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
    row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    text: { fontSize: 14, fontWeight: '600', color: palette.text, minWidth: 120, textAlign: 'center' },
  });
}
