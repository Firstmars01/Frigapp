/**
 * Fichier : CookActions.tsx
 * Rôle : les deux boutons "Cuisiné" d'une recette : rapide (doses de la recette)
 * ou ajusté (doses corrigées avant déduction).
 */
import { StyleSheet, View } from 'react-native';
import { AppButton } from '@/components/common/AppButton';

interface CookActionsProps {
  onQuick: () => void;
  onAdjust: () => void;
  done?: boolean;
}

/**
 * Boutons de cuisson.
 * @param props actions et état "stock déjà mis à jour"
 * @returns élément
 */
export function CookActions({ onQuick, onAdjust, done = false }: CookActionsProps) {
  if (done) return <AppButton label="Stock mis à jour" icon="checkmark-done-outline" disabled onPress={onQuick} />;
  return (
    <View style={styles.row}>
      <View style={styles.cell}>
        <AppButton label="Cuisiné (rapide)" icon="flash-outline" variant="primary" onPress={onQuick} />
      </View>
      <View style={styles.cell}>
        <AppButton label="Cuisiné (ajuster)" icon="options-outline" onPress={onAdjust} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1 },
});
