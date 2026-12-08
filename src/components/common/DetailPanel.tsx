/**
 * Fichier : DetailPanel.tsx
 * Rôle : colonne de droite d'un écran en deux colonnes (tablette) : contenu défilant, ou message
 * d'invitation quand rien n'est sélectionné.
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';

interface DetailPanelProps {
  emptyText: string;
  children?: ReactNode;
}

/**
 * Panneau de détail.
 * @param props contenu (ou rien) et message affiché à vide
 * @returns élément
 */
export function DetailPanel({ emptyText, children }: DetailPanelProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.panel}>
      {children ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>{emptyText}</Text>
      )}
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
    panel: { flex: 1, borderLeftWidth: 1, borderLeftColor: palette.border, justifyContent: 'center' },
    content: { padding: 16, gap: 12, paddingBottom: 40 },
    empty: { fontSize: 14, color: palette.textMuted, textAlign: 'center', padding: 24 },
  });
}
