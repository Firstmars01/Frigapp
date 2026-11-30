/**
 * Fichier : UndoCookBanner.tsx
 * Rôle : bandeau en haut de l'écran Recettes : dernière cuisson (moins de 24 h) et bouton
 * pour l'annuler. Invisible s'il n'y a rien à annuler.
 */
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Palette } from '@/constants/Colors';
import { useFocusData } from '@/hooks/useFocusData';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import * as CookingService from '@/services/CookingService';
import { msUntilUndoExpires } from '@/utils/UndoPlan';
import { AppButton } from '@/components/common/AppButton';
import { confirmUndoLastCook } from '@/components/recipes/CookSummary';

/**
 * Bandeau d'annulation.
 * @returns élément, ou rien
 */
export function UndoCookBanner() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data: lastCook, reload } = useFocusData(CookingService.getLastCook, null, '');

  // Se met à jour juste après une cuisson ou une annulation
  useEffect(() => CookingService.subscribeLastCook(() => void reload()), [reload]);

  // Se masque tout seul quand les 24 h sont écoulées
  useEffect(() => {
    if (!lastCook) return;
    const timer = setTimeout(() => void reload(), msUntilUndoExpires(lastCook, new Date()) + 1000);
    return () => clearTimeout(timer);
  }, [lastCook, reload]);

  if (!lastCook) return null;
  return (
    <View style={styles.banner}>
      <Ionicons name="arrow-undo-outline" size={18} color={palette.textMuted} />
      <Text style={styles.text} numberOfLines={2}>
        Dernière cuisson : {lastCook.title}
      </Text>
      <View>
        <AppButton label="Annuler" icon="arrow-undo" variant="ghost" onPress={confirmUndoLastCook} />
      </View>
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
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingLeft: 12,
      borderRadius: 12,
      backgroundColor: palette.surfaceAlt,
    },
    text: { flex: 1, fontSize: 13, color: palette.text },
  });
}
