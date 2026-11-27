/**
 * Fichier : FormField.tsx
 * Rôle : champ de saisie avec libellé, aux couleurs du thème.
 */
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

interface FormFieldProps extends TextInputProps {
  label: string;
}

/**
 * Champ de formulaire.
 * @param props libellé et propriétés standard de TextInput
 * @returns élément champ
 */
export function FormField({ label, style, ...inputProps }: FormFieldProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={palette.textMuted} style={[styles.input, style]} {...inputProps} />
    </View>
  );
}

/**
 * Crée les styles du champ.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    container: { gap: 6 },
    label: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
    input: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 15,
      color: palette.text,
      backgroundColor: palette.surface,
    },
  });
}
