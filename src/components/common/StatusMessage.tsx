/**
 * Fichier : StatusMessage.tsx
 * Rôle : message de statut coloré (succès ou erreur) avec icône.
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { usePalette } from '@/hooks/useTheme';

export interface Status {
  type: 'ok' | 'error';
  message: string;
}

/**
 * Affiche un statut, ou rien si null.
 * @param props statut
 * @returns élément ou null
 */
export function StatusMessage({ status }: { status: Status | null }) {
  const palette = usePalette();
  if (!status) return null;
  const color = status.type === 'ok' ? palette.success : palette.danger;
  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <Ionicons name={status.type === 'ok' ? 'checkmark-circle' : 'alert-circle'} size={18} color={color} />
      <Text style={[styles.text, { color }]}>{status.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  text: { flex: 1, fontSize: 14 },
});
