/**
 * Fichier : RecipeCard.tsx
 * Rôle : fiche d'une recette générée, avec les boutons "Cuisiné" (rapide / ajuster), "Sauvegarder"
 * et "Partager".
 */
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import type { GeneratedRecipe } from '@/types/Recipe';
import { AppButton } from '@/components/common/AppButton';
import { CookActions } from '@/components/recipes/CookActions';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';
import { shareRecipe } from '@/components/recipes/ShareRecipe';
import { formatRecipeTimeline, timesOf } from '@/utils/Format';

interface RecipeCardProps {
  recipe: GeneratedRecipe;
  cooked: boolean;
  saved: boolean;
  onQuickCook: () => void;
  onAdjustCook: () => void;
  onSave: () => void;
}

/**
 * Fiche recette.
 * @param props recette, états et actions
 * @returns élément
 */
export function RecipeCard({ recipe, cooked, saved, onQuickCook, onAdjustCook, onSave }: RecipeCardProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{recipe.title}</Text>
      <View style={styles.metaRow}>
        <Ionicons name="time-outline" size={16} color={palette.textMuted} />
        <Text style={styles.meta}>
          {recipe.servings} pers. - {formatRecipeTimeline(timesOf(recipe))}
        </Text>
        <Ionicons name="leaf-outline" size={16} color={palette.textMuted} />
        <Text style={styles.meta}>Anti-gaspi : {recipe.urgencyScore}/100</Text>
      </View>
      <RecipeDetails ingredients={recipe.ingredientsUsed} steps={recipe.steps} />
      <View style={styles.actions}>
        <CookActions done={cooked} onQuick={onQuickCook} onAdjust={onAdjustCook} />
        <AppButton
          label={saved ? 'Sauvegardée' : 'Sauvegarder'}
          icon={saved ? 'bookmark' : 'bookmark-outline'}
          disabled={saved}
          onPress={onSave}
        />
        <AppButton
          label="Partager"
          icon="share-social-outline"
          variant="ghost"
          onPress={() => shareRecipe({ ...recipe, ingredients: recipe.ingredientsUsed })}
        />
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
    card: { gap: 8, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
    title: { fontSize: 17, fontWeight: '700', color: palette.text },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    meta: { fontSize: 13, color: palette.textMuted, marginRight: 8 },
    actions: { gap: 8, marginTop: 8 },
  });
}
