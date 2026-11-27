/**
 * Fichier : RecipeFilters.tsx
 * Rôle : filtres de génération (mode Anti-Gaspi, temps maximum, envie ou contrainte).
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { useThemedStyles } from '@/hooks/useTheme';
import type { RecipeRequest } from '@/types/Recipe';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { FormField } from '@/components/common/FormField';

const TIME_OPTIONS: ChipOption<number>[] = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 45, label: '45 min' },
  { value: 0, label: 'Peu importe' },
];

interface RecipeFiltersProps {
  request: RecipeRequest;
  loading: boolean;
  onChange: (request: RecipeRequest) => void;
  onGenerate: () => void;
}

/**
 * Formulaire des filtres.
 * @param props filtres, état, actions
 * @returns élément
 */
export function RecipeFilters({ request, loading, onChange, onGenerate }: RecipeFiltersProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <AppButton
        label={request.antiWaste ? 'Mode Anti-Gaspi : activé' : 'Mode Anti-Gaspi : désactivé'}
        icon="leaf-outline"
        variant={request.antiWaste ? 'primary' : 'secondary'}
        onPress={() => onChange({ ...request, antiWaste: !request.antiWaste })}
      />
      <Text style={styles.label}>Temps maximum</Text>
      <ChipGroup
        options={TIME_OPTIONS}
        selected={request.maxPrepMinutes}
        onSelect={(maxPrepMinutes) => onChange({ ...request, maxPrepMinutes })}
      />
      <FormField
        label="Envie ou contrainte (facultatif)"
        placeholder="Ex : Végétarien, Sans four, Envie de pâtes"
        value={request.wish}
        maxLength={LIMITS.wishMax}
        onChangeText={(wish) => onChange({ ...request, wish })}
      />
      <AppButton label="Générer 3 recettes" icon="sparkles-outline" variant="primary" loading={loading} onPress={onGenerate} />
      <Text style={styles.hint}>Les produits déjà périmés ne sont jamais proposés.</Text>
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
    container: { gap: 12 },
    label: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
    hint: { fontSize: 12, color: palette.textMuted, textAlign: 'center' },
  });
}
