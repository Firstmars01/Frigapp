/**
 * Fichier : ExpiryBadge.tsx
 * Rôle : badge coloré de péremption (rouge, orange, vert, gris).
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { getExpiryStatus, type ExpiryLevel } from '@/utils/ExpiryStatus';

/**
 * Associe un niveau à une couleur.
 * @param palette palette courante
 * @param level niveau
 * @returns couleur
 */
function levelColor(palette: Palette, level: ExpiryLevel): string {
  if (level === 'danger') return palette.danger;
  if (level === 'warning') return palette.warning;
  if (level === 'empty') return palette.neutral;
  return palette.success;
}

/**
 * Badge de péremption d'un article.
 * @param props article
 * @returns élément badge
 */
export function ExpiryBadge({ item }: { item: Pick<PantryItem, 'expiryDate' | 'isPermanent' | 'quantity'> }) {
  const palette = usePalette();
  const status = getExpiryStatus(item);
  const color = levelColor(palette, status.level);
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{status.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  text: { fontSize: 12, fontWeight: '600' },
});
