/**
 * Fichier : RecipeGenerator.tsx
 * Rôle : sous-onglet "Générer" : filtres, appel IA, fiches recettes, déduction du stock et sauvegarde.
 * Les recettes générées restent affichées tant que l'app est ouverte (pas de nouvel appel IA).
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { LIMITS } from '@/constants/Config';
import { useApiKey } from '@/hooks/useApiKey';
import { useCooking } from '@/hooks/useCooking';
import { useSessionState } from '@/hooks/useSessionState';
import * as RecipePreferencesService from '@/services/RecipePreferencesService';
import * as RecipeService from '@/services/RecipeService';
import { playSound } from '@/services/SoundService';
import type { GeneratedRecipe, RecipeRequest } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { CookAdjustModal } from '@/components/recipes/CookAdjustModal';
import { RecipeCard } from '@/components/recipes/RecipeCard';
import { RecipeFilters } from '@/components/recipes/RecipeFilters';

// Filtres de départ (le nombre de personnes est ensuite repris des Réglages)
const DEFAULT_REQUEST: RecipeRequest = {
  antiWaste: true,
  maxPrepMinutes: 0,
  wish: '',
  servings: LIMITS.servingsDefault,
  theme: null,
  mustUseIds: [],
  difficulty: 'simple',
};

/**
 * Générateur de recettes.
 * @returns élément
 */
export function RecipeGenerator() {
  const { hasKey, loading: keyLoading } = useApiKey();
  // Recettes, filtres et états gardés tant que l'app est ouverte : changer d'onglet ne les
  // efface plus, seule une nouvelle génération les remplace
  const [request, setRequest] = useSessionState<RecipeRequest>('recipes.request', DEFAULT_REQUEST);
  const [servingsLoaded, setServingsLoaded] = useSessionState('recipes.servingsLoaded', false);
  const [recipes, setRecipes] = useSessionState<GeneratedRecipe[]>('recipes.generated', []);
  const [cooked, setCooked] = useSessionState<Set<number>>('recipes.cooked', new Set());
  const [saved, setSaved] = useSessionState<Set<number>>('recipes.saved', new Set());
  const [loading, setLoading] = useState(false);
  const { cookQuick, openAdjust, adjustModalProps } = useCooking();

  // Vrai dès que l'utilisateur change le nombre de personnes : la valeur enregistrée ne l'écrase plus
  const servingsTouched = useRef(false);

  // Au premier affichage de la session : reprend le dernier nombre de personnes choisi
  useEffect(() => {
    if (servingsLoaded) return;
    RecipePreferencesService.getDefaultServings()
      .then((servings) => {
        if (!servingsTouched.current) setRequest((previous) => ({ ...previous, servings }));
      })
      .catch(() => undefined)
      .finally(() => setServingsLoaded(true));
  }, [servingsLoaded, setRequest, setServingsLoaded]);

  /**
   * Met à jour les filtres et mémorise le nombre de personnes choisi.
   * @param next nouveaux filtres
   */
  const changeRequest = (next: RecipeRequest) => {
    if (next.servings !== request.servings) {
      servingsTouched.current = true;
      RecipePreferencesService.setDefaultServings(next.servings).catch(() => undefined);
    }
    setRequest(next);
  };

  /** Lance la génération. */
  const generate = async () => {
    playSound('recipeStart');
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
   * Marque une recette comme cuisinée (bouton désactivé).
   * @param index position de la recette
   * @returns fonction appelée après la déduction
   */
  const markCooked = (index: number) => () => setCooked((previous) => new Set(previous).add(index));

  /**
   * Sauvegarde une recette en favori.
   * @param index position de la recette
   */
  const save = async (index: number) => {
    const recipe = recipes[index];
    if (!recipe) return;
    try {
      const outcome = await RecipeService.saveRecipe(RecipeService.toSavedInput(recipe));
      setSaved((previous) => new Set(previous).add(index));
      if (outcome === 'duplicate') Alert.alert('Déjà en favori', 'Une recette du même nom existe déjà.');
      else playSound('recipeStart');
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
      <RecipeFilters request={request} loading={loading} onChange={changeRequest} onGenerate={() => void generate()} />
      {recipes.map((recipe, index) => (
        <RecipeCard
          key={`${recipe.title}-${index}`}
          recipe={recipe}
          cooked={cooked.has(index)}
          saved={saved.has(index)}
          onQuickCook={() => cookQuick({ title: recipe.title, ingredients: recipe.ingredientsUsed }, markCooked(index))}
          onAdjustCook={() => openAdjust({ title: recipe.title, ingredients: recipe.ingredientsUsed }, markCooked(index))}
          onSave={() => void save(index)}
        />
      ))}
      <CookAdjustModal {...adjustModalProps} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 40 },
});
