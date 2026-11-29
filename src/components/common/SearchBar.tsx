/**
 * Fichier : SearchBar.tsx
 * Rôle : champ de recherche avec icône loupe et bouton pour effacer.
 */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

/**
 * Barre de recherche.
 * @param props texte, action de saisie, texte d'aide
 * @returns élément
 */
export function SearchBar({ value, onChangeText, placeholder = 'Rechercher un produit' }: SearchBarProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Ionicons name="search" size={18} color={palette.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        maxLength={LIMITS.nameMax}
        autoCorrect={false}
        returnKeyType="search"
        style={styles.input}
        accessibilityLabel={placeholder}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} accessibilityRole="button" accessibilityLabel="Effacer la recherche" hitSlop={8}>
          <Ionicons name="close-circle" size={18} color={palette.textMuted} />
        </Pressable>
      ) : null}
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
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      backgroundColor: palette.surface,
    },
    input: { flex: 1, paddingVertical: 10, fontSize: 15, color: palette.text },
  });
}
