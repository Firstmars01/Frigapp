/**
 * Fichier : MyRecipesList.tsx
 * Rôle : sous-onglet "Mes recettes" : recettes enregistrées (favoris IA et recettes manuelles),
 * création, modification, suppression, et déduction du stock après cuisson.
 */
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Palette } from '@/constants/Colors';
import * as RecipeRepository from '@/database/RecipeRepository';
import { useCooking } from '@/hooks/useCooking';
import { SIDE_COLUMN_WIDTH } from '@/constants/Layout';
import { useFocusData } from '@/hooks/useFocusData';
import { useLayoutMode } from '@/hooks/useLayoutMode';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import * as RecipeService from '@/services/RecipeService';
import { playSound } from '@/services/SoundService';
import type { RecipeDraft, SavedRecipe } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { formatRecipeTimeline, timesOf } from '@/utils/Format';
import { draftFromRecipe, emptyRecipeDraft } from '@/utils/RecipeDraft';
import { AppButton } from '@/components/common/AppButton';
import { DetailPanel } from '@/components/common/DetailPanel';
import { EmptyState } from '@/components/common/EmptyState';
import { IconButton } from '@/components/common/IconButton';
import { CookAdjustModal } from '@/components/recipes/CookAdjustModal';
import { RecipeFormModal } from '@/components/recipes/RecipeFormModal';
import { ScalableRecipeBody } from '@/components/recipes/ScalableRecipeBody';
import { shareRecipe } from '@/components/recipes/ShareRecipe';

const NO_RECIPES: SavedRecipe[] = [];

/**
 * Liste des recettes enregistrées.
 * @returns élément
 */
export function MyRecipesList() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { data: recipes, error, reload } = useFocusData(RecipeRepository.findAll, NO_RECIPES, 'Impossible de charger les recettes.');
  const { cookQuick, openAdjust, adjustModalProps } = useCooking();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const { twoColumns } = useLayoutMode();
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<SavedRecipe | null>(null);

  const formInitial = useMemo(() => (editing ? draftFromRecipe(editing) : emptyRecipeDraft()), [editing]);

  /**
   * Ouvre le formulaire (création ou modification).
   * @param recipe recette à modifier, ou null pour en créer une
   */
  const openForm = (recipe: SavedRecipe | null) => {
    setEditing(recipe);
    setFormVisible(true);
  };

  /**
   * Enregistre le formulaire (les erreurs remontent au formulaire).
   * @param draft valeurs saisies
   */
  const submitForm = async (draft: RecipeDraft) => {
    if (editing) {
      await RecipeService.updateRecipe(editing.id, draft);
    } else {
      await RecipeService.createRecipe(draft);
      playSound('recipeStart');
    }
    setFormVisible(false);
    await reload();
  };

  /**
   * Supprime une recette après confirmation.
   * @param recipe recette
   */
  const confirmDelete = (recipe: SavedRecipe) => {
    Alert.alert('Supprimer cette recette ?', recipe.title, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          RecipeService.deleteSavedRecipe(recipe.id)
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
            <EmptyState icon="bookmark-outline" title="Aucune recette" message="Crée ta propre recette ou sauvegarde une recette générée." />
          }
          renderItem={({ item: recipe }) => {
            const expanded = expandedId === recipe.id;
            return (
              <View style={[styles.card, twoColumns && expanded && styles.cardSelected]}>
                <View style={styles.header}>
                  <Pressable style={styles.titleArea} accessibilityRole="button" onPress={() => setExpandedId(expanded ? null : recipe.id)}>
                    <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={18} color={palette.textMuted} />
                    <View style={styles.titleTexts}>
                      <Text style={styles.title}>{recipe.title}</Text>
                      <Text style={styles.meta}>
                        {[`${recipe.servings} pers.`, formatRecipeTimeline(timesOf(recipe))].filter(Boolean).join(' - ')}
                      </Text>
                    </View>
                  </Pressable>
                  <IconButton icon="create-outline" label="Modifier la recette" onPress={() => openForm(recipe)} />
                  <IconButton icon="share-social-outline" label="Partager la recette" onPress={() => shareRecipe(recipe)} />
                  <IconButton icon="trash-outline" label="Supprimer la recette" color={palette.danger} onPress={() => confirmDelete(recipe)} />
                </View>
                {expanded && !twoColumns ? (
                  <ScalableRecipeBody
                    key={`${recipe.id}-${recipe.servings}`}
                    recipe={{ ...recipe, urgencyScore: 0 }}
                    onQuickCook={(target) => cookQuick(target)}
                    onAdjustCook={(target) => openAdjust(target)}
                  />
                ) : null}
              </View>
            );
          }}
        />
        <View style={styles.footer}>
          <AppButton label="Nouvelle recette" icon="add" variant="primary" onPress={() => openForm(null)} />
        </View>
      </View>
      {/* Tablette en deux colonnes : détail de la recette touchée à droite */}
      {twoColumns ? (
        <DetailPanel emptyText="Touche une recette pour voir son détail.">
          {selected ? (
            <>
              <Text style={styles.detailTitle}>{selected.title}</Text>
              <ScalableRecipeBody
                key={`${selected.id}-${selected.servings}`}
                recipe={{ ...selected, urgencyScore: 0 }}
                onQuickCook={(target) => cookQuick(target)}
                onAdjustCook={(target) => openAdjust(target)}
              />
            </>
          ) : null}
        </DetailPanel>
      ) : null}
      <RecipeFormModal
        visible={formVisible}
        title={editing ? 'Modifier la recette' : 'Nouvelle recette'}
        initial={formInitial}
        onClose={() => setFormVisible(false)}
        onSubmit={submitForm}
      />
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
    footer: { padding: 16, paddingTop: 0 },
  });
}
