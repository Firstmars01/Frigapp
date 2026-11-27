/**
 * Fichier : SwitchRow.tsx
 * Rôle : ligne libellé + interrupteur (article permanent, notifications...).
 */
import { StyleSheet, Switch, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

interface SwitchRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
}

/**
 * Ligne avec interrupteur.
 * @param props libellé, description, valeur, action
 * @returns élément
 */
export function SwitchRow({ label, description, value, onValueChange, disabled = false }: SwitchRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ true: palette.primary, false: palette.border }}
        accessibilityLabel={label}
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
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    texts: { flex: 1, gap: 2 },
    label: { fontSize: 15, fontWeight: '600', color: palette.text },
    description: { fontSize: 13, color: palette.textMuted },
  });
}
