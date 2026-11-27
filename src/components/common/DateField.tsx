/**
 * Fichier : DateField.tsx
 * Rôle : sélection d'une date via le calendrier natif Android (date de péremption saisie manuellement).
 */
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { formatDateFr, parseIsoDate, toIsoDate } from '@/utils/DateUtils';
import { IconButton } from '@/components/common/IconButton';

interface DateFieldProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
}

/**
 * Champ date avec bouton d'effacement.
 * @param props libellé, date ISO ou null, action
 * @returns élément champ
 */
export function DateField({ label, value, onChange }: DateFieldProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);

  /** Ouvre le calendrier natif. */
  const openPicker = () => {
    DateTimePickerAndroid.open({
      value: parseIsoDate(value) ?? new Date(),
      mode: 'date',
      onChange: (event, date) => {
        if (event.type === 'set' && date) onChange(toIsoDate(date));
      },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" onPress={openPicker} style={styles.field}>
          <Ionicons name="calendar-outline" size={18} color={palette.textMuted} />
          <Text style={value ? styles.value : styles.placeholder}>{value ? formatDateFr(value) : 'Aucune date'}</Text>
        </Pressable>
        {value ? <IconButton icon="close-circle-outline" label="Effacer la date" onPress={() => onChange(null)} /> : null}
      </View>
    </View>
  );
}

/**
 * Crée les styles du champ date.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    container: { gap: 6 },
    label: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    field: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 11,
      backgroundColor: palette.surface,
    },
    value: { fontSize: 15, color: palette.text },
    placeholder: { fontSize: 15, color: palette.textMuted },
  });
}
