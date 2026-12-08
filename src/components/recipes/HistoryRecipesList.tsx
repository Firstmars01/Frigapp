/**
 * Fichier : HistoryRecipesList.tsx
 * Rôle : sous-onglet "Historique" : les recettes réellement cuisinées (200 dernières, dernière
 * cuisson d'abord), distinctes de "Mes recettes" : détail, Sauvegarder, Cuisiné, Supprimer.
 */
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Palette } from '@/constants/Colors';
import * as RecipeHistoryRepository from '@/database/RecipeHistoryRepository';
import { useCooking } from '@/hooks/useCooking';
import { SIDE_COLUMN_WIDTH } from '@/constants/Layout';
import { useFocusData } from '@/hooks/useFocusData';
import { useLayoutMode } from '@/hooks/useLayoutMode';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import * as RecipeService from '@/services/RecipeService';
import { playSound } from '@/services/SoundService';
import type { HistoryRecipe } from '@/types/Recipe';
import { formatShortDate } from '@/utils/DateUtils';
import { toUserMessage } from '@/utils/Errors';
import { formatRecipeTimeline, timesOf } from '@/utils/Format';
import { DetailPanel } from '@/components/common/DetailPanel';
import { EmptyState } from '@/components/common/EmptyState';
import { IconButton } from '@/components/common/IconButton';
import { CookAdjustModal } from '@/components/recipes/CookAdjustModal';
import { ScalableRecipeBody } from '@/components/recipes/ScalableRecipeBody';
import { shareRecipe } from '@/components/recipes/ShareRecipe';

const NO_RECIPES: HistoryRecipe[] = [];

/**
 * Liste de l'historique.
 * @returns élément
 */
export function HistoryRecipesList() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data: recipes, error, reload } = useFocusData(RecipeHistoryRepository.findAll, NO_RECIPES, "Impossible de charger l'historique.");
  const { cookQuick, openAdjust, adjustModalProps } = useCooking();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const { twoColumns } = useLayoutMode();

  /**
   * Enregistre une recette de l'historique dans "Mes recettes".
   * @param recipe recette
   */
  const save = async (recipe: HistoryRecipe) => {
    try {
      const outcome = await RecipeService.saveRecipe({
        title: recipe.title,
        servings: recipe.servings,
        prepTimeMinutes: recipe.prepTimeMinutes,
        marinadeMinutes: recipe.marinadeMinutes,
        cookingMinutes: recipe.cookingMinutes,
        totalTimeMinutes: recipe.totalTimeMinutes,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
      });
      if (outcome === 'duplicate') {
        Alert.alert('Déjà enregistrée', 'Une recette du même nom est déjà dans Mes recettes.');
        return;
      }
      playSound('recipeStart');
      Alert.alert('Enregistrée', `${recipe.title} est dans Mes recettes.`);
    } catch (caught) {
      Alert.alert('Erreur', toUserMessage(caught, 'Sauvegarde impossible.'));
    }
  };

  /**
   * Supprime une recette de l'historique après confirmation.
   * @param recipe recette
   */
  const confirmDelete = (recipe: HistoryRecipe) => {
    Alert.alert("Retirer de l'historique ?", `${recipe.title}\nElle pourra de nouveau être proposée par l'IA si elle n'est pas dans Mes recettes.`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Retirer',
        style: 'destructive',
        onPress: () => {
          RecipeService.deleteHistoryRecipe(recipe.id)
            .then(() => {
              playSound('itemDeleted');
              return reload();
            })
            .catch((caught: unknown) => Alert.alert('Erreur', toUserMessage(caught, 'Suppression impossible.')));
        },
      },
    ]);
  };

  // Sur tablette en deux colonnes, la recette touchée s'affiche à droite au lieu de se déplier
  const selected = twoColumns ? (recipes.find((recipe) => recipe.id === expandedId) ?? null) : null;

  if (error) return <EmptyState icon="alert-circle-outline" title={error} />;

  return (
    <View style={[styles.screen, twoColumns && styles.row]}>
      <View style={[styles.listColumn, twoColumns && styles.listColumnSide]}>
        <FlatList
          data={recipes}
          keyExtractor={(recipe) => String(recipe.id)}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState icon="time-outline" title="Historique vide" message="Les recettes que tu cuisines apparaîtront ici." />
          }
          renderItem={({ item: recipe }) => {
            const expanded = expandedId === recipe.id;
            const meta = [formatShortDate(recipe.createdAt), `${recipe.servings} pers.`, formatRecipeTimeline(timesOf(recipe))];
            return (
              <View style={[styles.card, twoColumns && expanded && styles.cardSelected]}>
                <View style={styles.header}>
                  <Pressable style={styles.titleArea} accessibilityRole="button" onPress={() => setExpandedId(expanded ? null : recipe.id)}>
                    <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={18} color={palette.textMuted} />
                    <View style={styles.titleTexts}>
                      <Text style={styles.title}>{recipe.title}</Text>
                      <Text style={styles.meta}>{meta.filter(Boolean).join(' - ')}</Text>
                    </View>
                  </Pressable>
                  <IconButton icon="bookmark-outline" label="Enregistrer dans Mes recettes" onPress={() => void save(recipe)} />
                  <IconButton icon="share-social-outline" label="Partager la recette" onPress={() => shareRecipe(recipe)} />
                  <IconButton icon="trash-outline" label="Retirer de l'historique" color={palette.danger} onPress={() => confirmDelete(recipe)} />
                </View>
                {expanded && !twoColumns ? (
                  <ScalableRecipeBody
                    key={`${recipe.id}-${recipe.servings}`}
                    recipe={recipe}
                    onQuickCook={(target) => cookQuick(target)}
                    onAdjustCook={(target) => openAdjust(target)}
                  />
                ) : null}
              </View>
            );
          }}
        />
      </View>
      {/* Tablette en deux colonnes : détail de la recette touchée à droite */}
      {twoColumns ? (
        <DetailPanel emptyText="Touche une recette pour voir son détail.">
          {selected ? (
            <>
              <Text style={styles.detailTitle}>{selected.title}</Text>
              <ScalableRecipeBody
                key={`${selected.id}-${selected.servings}`}
                recipe={selected}
                onQuickCook={(target) => cookQuick(target)}
                onAdjustCook={(target) => openAdjust(target)}
              />
            </>
          ) : null}
        </DetailPanel>
      ) : null}
      <CookAdjustModal {...adjustModalProps} />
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
    screen: { flex: 1 },
    row: { flexDirection: 'row' },
    listColumn: { flex: 1 },
    listColumnSide: { flex: 0, width: SIDE_COLUMN_WIDTH },
    cardSelected: { borderColor: palette.primary, borderWidth: 2 },
    detailTitle: { fontSize: 18, fontWeight: '700', color: palette.text },
    list: { padding: 16, gap: 12, flexGrow: 1 },
    card: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, gap: 6 },
    header: { flexDirection: 'row', alignItems: 'center' },
    titleArea: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
    titleTexts: { flex: 1 },
    title: { fontSize: 15, fontWeight: '600', color: palette.text },
    meta: { fontSize: 12, color: palette.textMuted },
  });
}
