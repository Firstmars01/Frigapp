/**
 * Fichier : RecipeGenerator.tsx
 * Rôle : sous-onglet "Générer" : filtres, appel IA, fiches recettes, déstockage et sauvegarde.
 */
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useApiKey } from '@/hooks/useApiKey';
import * as RecipeService from '@/services/RecipeService';
import * as ShoppingService from '@/services/ShoppingService';
import type { GeneratedRecipe, RecipeRequest } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { pluralize } from '@/utils/Format';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { RecipeCard } from '@/components/recipes/RecipeCard';
import { RecipeFilters } from '@/components/recipes/RecipeFilters';

/**
 * Affiche le bilan du déstockage et propose d'ajouter les produits épuisés aux courses.
 * @param result bilan renvoyé par le service
 */
function showCookSummary(result: RecipeService.CookResult): void {
  const lines = [`${pluralize(result.updatedCount, 'article mis à jour', 'articles mis à jour')}.`];
  if (result.skipped.length > 0) lines.push(`Unités incompatibles, non déduits : ${result.skipped.join(', ')}.`);
  if (result.depleted.length === 0) {
    Alert.alert('Bon appétit !', lines.join('\n'));
    return;
  }
  lines.push(`Épuisés : ${result.depleted.map((item) => item.name).join(', ')}.`);
  Alert.alert('Bon appétit !', lines.join('\n'), [
    { text: 'OK', style: 'cancel' },
    {
      text: 'Ajouter aux courses',
      onPress: () => {
        ShoppingService.addFromPantryItems(result.depleted).catch(() =>
          Alert.alert('Erreur', "Impossible d'ajouter à la liste de courses."),
        );
      },
    },
  ]);
}

/**
 * Générateur de recettes.
 * @returns élément
 */
export function RecipeGenerator() {
  const { hasKey, loading: keyLoading } = useApiKey();
  const [request, setRequest] = useState<RecipeRequest>({ antiWaste: true, maxPrepMinutes: 0, wish: '' });
  const [recipes, setRecipes] = useState<GeneratedRecipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [cooked, setCooked] = useState<Set<number>>(new Set());
  const [saved, setSaved] = useState<Set<number>>(new Set());

  /** Lance la génération. */
  const generate = async () => {
    setLoading(true);
    try {
      setRecipes(await RecipeService.generateFromStock(request));
      setCooked(new Set());
      setSaved(new Set());
    } catch (error) {
      Alert.alert('Génération impossible', toUserMessage(error, 'Une erreur est survenue. Réessaie.'));
    } finally {
      setLoading(false);
    }
  };

  /**
   * Déduit les ingrédients d'une recette après confirmation.
   * @param index position de la recette
   */
  const confirmCook = (index: number) => {
    const recipe = recipes[index];
    if (!recipe) return;
    Alert.alert('Mettre à jour le stock ?', 'Les quantités utilisées seront déduites de ton inventaire.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Confirmer',
        onPress: () => {
          RecipeService.cookRecipe(recipe)
            .then((result) => {
              setCooked((previous) => new Set(previous).add(index));
              showCookSummary(result);
            })
            .catch((error: unknown) => Alert.alert('Erreur', toUserMessage(error, 'Mise à jour du stock impossible.')));
        },
      },
    ]);
  };

  /**
   * Sauvegarde une recette en favori.
   * @param index position de la recette
   */
  const save = async (index: number) => {
    const recipe = recipes[index];
    if (!recipe) return;
    try {
      const outcome = await RecipeService.saveRecipe(recipe);
      setSaved((previous) => new Set(previous).add(index));
      if (outcome === 'duplicate') Alert.alert('Déjà en favori', 'Une recette du même nom existe déjà.');
    } catch (error) {
      Alert.alert('Erreur', toUserMessage(error, 'Sauvegarde impossible.'));
    }
  };

  if (!keyLoading && !hasKey) {
    return (
      <EmptyState
        icon="key-outline"
        title="Clé API requise"
        message="Ajoute ta clé Gemini gratuite dans les Réglages pour générer des recettes."
        action={<AppButton label="Ouvrir les Réglages" icon="settings-outline" variant="primary" onPress={() => router.push('/settings')} />}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <RecipeFilters request={request} loading={loading} onChange={setRequest} onGenerate={() => void generate()} />
      {recipes.map((recipe, index) => (
        <RecipeCard
          key={`${recipe.title}-${index}`}
          recipe={recipe}
          cooked={cooked.has(index)}
          saved={saved.has(index)}
          onCook={() => confirmCook(index)}
          onSave={() => void save(index)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 40 },
});
