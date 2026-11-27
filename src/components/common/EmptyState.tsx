/**
 * Fichier : EmptyState.tsx
 * Rôle : message centré pour une liste vide, une erreur ou une action requise.
 */
import type { ReactNode } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import type { IconName } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  action?: ReactNode;
}

/**
 * Bloc d'état vide.
 * @param props icône, titre, message, action facultative
 * @returns élément
 */
export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={palette.textMuted} />
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {action}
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
    container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 },
    title: { fontSize: 17, fontWeight: '600', color: palette.text, textAlign: 'center' },
    message: { fontSize: 14, color: palette.textMuted, textAlign: 'center', marginBottom: 8 },
  });
}
