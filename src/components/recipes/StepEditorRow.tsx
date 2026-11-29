/**
 * Fichier : StepEditorRow.tsx
 * Rôle : ligne d'étape numérotée du formulaire de recette (texte multiligne, suppression).
 */
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { IconButton } from '@/components/common/IconButton';

interface StepEditorRowProps {
  index: number;
  text: string;
  onChange: (text: string) => void;
  onRemove: () => void;
}

/**
 * Ligne d'étape.
 * @param props position, texte et actions
 * @returns élément
 */
export function StepEditorRow({ index, text, onChange, onRemove }: StepEditorRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.number}>{index + 1}.</Text>
      <TextInput
        value={text}
        onChangeText={onChange}
        placeholder="Décris l'étape"
        placeholderTextColor={palette.textMuted}
        maxLength={LIMITS.stepMax}
        multiline
        style={styles.input}
        accessibilityLabel={`Étape ${index + 1}`}
      />
      <IconButton icon="trash-outline" label={`Retirer l'étape ${index + 1}`} color={palette.danger} size={20} onPress={onRemove} />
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
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
    number: { fontSize: 15, fontWeight: '700', color: palette.primary, minWidth: 22, paddingTop: 10 },
    input: {
      flex: 1,
      minHeight: 44,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      paddingHorizontal: 10,
      paddingVertical: 8,
      fontSize: 15,
      color: palette.text,
      backgroundColor: palette.surface,
      textAlignVertical: 'top',
    },
  });
}
