/**
 * Fichier : FavoriteRecipesList.tsx
 * Rôle : sous-onglet "Favoris" : liste des recettes sauvegardées (dépliables, supprimables).
 */
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Palette } from '@/constants/Colors';
import * as RecipeRepository from '@/database/RecipeRepository';
import { useFocusData } from '@/hooks/useFocusData';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import * as RecipeService from '@/services/RecipeService';
import type { SavedRecipe } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { EmptyState } from '@/components/common/EmptyState';
import { IconButton } from '@/components/common/IconButton';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';

const NO_RECIPES: SavedRecipe[] = [];

/**
 * Liste des favoris.
 * @returns élément
 */
export function FavoriteRecipesList() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data: recipes, error, reload } = useFocusData(RecipeRepository.findAll, NO_RECIPES, 'Impossible de charger les favoris.');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  /**
   * Supprime un favori après confirmation.
   * @param recipe recette
   */
  const confirmDelete = (recipe: SavedRecipe) => {
    Alert.alert('Supprimer ce favori ?', recipe.title, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          RecipeService.deleteSavedRecipe(recipe.id)
            .then(reload)
            .catch((caught: unknown) => Alert.alert('Erreur', toUserMessage(caught, 'Suppression impossible.')));
        },
      },
    ]);
  };

  if (error) return <EmptyState icon="alert-circle-outline" title={error} />;

  return (
    <FlatList
      data={recipes}
      keyExtractor={(recipe) => String(recipe.id)}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<EmptyState icon="bookmark-outline" title="Aucun favori" message="Sauvegarde une recette générée pour la retrouver ici." />}
      renderItem={({ item: recipe }) => {
        const expanded = expandedId === recipe.id;
        return (
          <View style={styles.card}>
            <View style={styles.header}>
              <Pressable
                style={styles.titleArea}
                accessibilityRole="button"
                onPress={() => setExpandedId(expanded ? null : recipe.id)}
              >
                <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={18} color={palette.textMuted} />
                <View style={styles.titleTexts}>
                  <Text style={styles.title}>{recipe.title}</Text>
                  {recipe.prepTimeMinutes ? <Text style={styles.meta}>{recipe.prepTimeMinutes} min</Text> : null}
                </View>
              </Pressable>
              <IconButton icon="trash-outline" label="Supprimer le favori" color={palette.danger} onPress={() => confirmDelete(recipe)} />
            </View>
            {expanded ? <RecipeDetails ingredients={recipe.ingredients} steps={recipe.steps} /> : null}
          </View>
        );
      }}
    />
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    list: { padding: 16, gap: 12, flexGrow: 1 },
    card: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, gap: 6 },
    header: { flexDirection: 'row', alignItems: 'center' },
    titleArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    titleTexts: { flex: 1 },
    title: { fontSize: 15, fontWeight: '600', color: palette.text },
    meta: { fontSize: 12, color: palette.textMuted },
  });
}
