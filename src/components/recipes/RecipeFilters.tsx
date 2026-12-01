/**
 * Fichier : RecipeFilters.tsx
 * Rôle : filtres de génération : produits imposés avec quantité (prioritaires), anti-gaspi,
 * nombre de personnes, thème,
 * temps actif, marinade longue et cuisson longue (combinables), difficulté, envie libre.
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { RECIPE_THEMES, RECIPE_THEME_LABELS, TIME_CHOICES, type RecipeDifficulty, type RecipeTheme } from '@/constants/RecipeOptions';
import { useThemedStyles } from '@/hooks/useTheme';
import type { RecipeRequest } from '@/types/Recipe';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { FormField } from '@/components/common/FormField';
import { ServingsStepper } from '@/components/common/ServingsStepper';
import { SwitchRow } from '@/components/common/SwitchRow';
import { MustUsePicker } from '@/components/recipes/MustUsePicker';

// "aucun" sert seulement à l'affichage : il correspond à un thème vide
type ThemeChoice = RecipeTheme | 'aucun';
const THEME_OPTIONS: ChipOption<ThemeChoice>[] = [
  { value: 'aucun', label: 'Aucun' },
  ...RECIPE_THEMES.map((theme) => ({ value: theme, label: RECIPE_THEME_LABELS[theme] })),
];
const DIFFICULTY_OPTIONS: ChipOption<RecipeDifficulty>[] = [
  { value: 'simple', label: 'Simple' },
  { value: 'elaborate', label: 'Élaborée (plus d\'épices et d\'étapes)' },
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

  /**
   * Modifie un filtre.
   * @param patch champs modifiés
   */
  const update = (patch: Partial<RecipeRequest>) => onChange({ ...request, ...patch });

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Produits imposés et quantités (prioritaires, 5 maximum)</Text>
      <MustUsePicker selections={request.mustUse} onChange={(mustUse) => update({ mustUse })} />
      <AppButton
        label={request.antiWaste ? 'Mode Anti-Gaspi : activé' : 'Mode Anti-Gaspi : désactivé'}
        icon="leaf-outline"
        variant={request.antiWaste ? 'primary' : 'secondary'}
        onPress={() => update({ antiWaste: !request.antiWaste })}
      />
      <ServingsStepper value={request.servings} onChange={(servings) => update({ servings })} />
      <Text style={styles.label}>Thème</Text>
      <ChipGroup
        options={THEME_OPTIONS}
        selected={request.theme ?? 'aucun'}
        onSelect={(theme) => update({ theme: theme === 'aucun' ? null : theme })}
        scrollable
      />
      <Text style={styles.label}>Temps actif maximum</Text>
      <ChipGroup options={TIME_CHOICES} selected={request.maxPrepMinutes} onSelect={(maxPrepMinutes) => update({ maxPrepMinutes })} />
      <SwitchRow
        label="Marinade longue"
        description="De 4 h à 48 h avant la cuisson."
        value={request.longMarinade}
        onValueChange={(longMarinade) => update({ longMarinade })}
      />
      <SwitchRow
        label="Cuisson longue"
        description="De 2 h à 8 h : mijoté, four doux, cocotte."
        value={request.longCooking}
        onValueChange={(longCooking) => update({ longCooking })}
      />
      <Text style={styles.label}>Difficulté</Text>
      <ChipGroup options={DIFFICULTY_OPTIONS} selected={request.difficulty} onSelect={(difficulty) => update({ difficulty })} />
      <FormField
        label="Envie ou contrainte (facultatif)"
        placeholder="Ex : Sans gluten, Envie de pâtes, Plat d'hiver"
        value={request.wish}
        maxLength={LIMITS.wishMax}
        onChangeText={(wish) => update({ wish })}
      />
      <AppButton label="Générer 3 recettes" icon="sparkles-outline" variant="primary" loading={loading} onPress={onGenerate} />
      <Text style={styles.hint}>Les produits périmés et les recettes déjà proposées ne sont jamais reproposés.</Text>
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
