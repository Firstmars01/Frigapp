/**
 * Fichier : RecipeDetails.tsx
 * Rôle : affichage des ingrédients et des étapes numérotées d'une recette (partagé par
 * les recettes générées et les favoris).
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';
import type { RecipeIngredient } from '@/types/Recipe';
import { formatQuantity } from '@/utils/Format';

interface RecipeDetailsProps {
  ingredients: RecipeIngredient[];
  steps: string[];
}

/**
 * Détail d'une recette.
 * @param props ingrédients et étapes
 * @returns élément
 */
export function RecipeDetails({ ingredients, steps }: RecipeDetailsProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Ingrédients</Text>
      {ingredients.map((ingredient, index) => (
        <Text key={`${ingredient.name}-${index}`} style={styles.line}>
          • {ingredient.name}
          {ingredient.quantityUsed > 0 ? ` : ${formatQuantity(ingredient.quantityUsed)} ${ingredient.unit}` : ''}
        </Text>
      ))}
      <Text style={styles.heading}>Étapes</Text>
      {steps.map((step, index) => (
        <View key={`step-${index}`} style={styles.stepRow}>
          <Text style={styles.stepNumber}>{index + 1}.</Text>
          <Text style={styles.stepText}>{step}</Text>
        </View>
      ))}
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
    container: { gap: 4 },
    heading: { fontSize: 14, fontWeight: '700', color: palette.text, marginTop: 8 },
    line: { fontSize: 14, color: palette.text },
    stepRow: { flexDirection: 'row', gap: 6 },
    stepNumber: { fontSize: 14, fontWeight: '700', color: palette.primary, minWidth: 20 },
    stepText: { flex: 1, fontSize: 14, color: palette.text, lineHeight: 20 },
  });
}
