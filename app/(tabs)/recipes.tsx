/**
 * Fichier : app/(tabs)/recipes.tsx
 * Rôle : écran Recettes, avec trois sous-onglets : "Générer" (IA), "Mes recettes" (enregistrées)
 * et "Historique" (toutes les recettes déjà générées), plus le bandeau d'annulation de cuisson.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { HistoryRecipesList } from '@/components/recipes/HistoryRecipesList';
import { MyRecipesList } from '@/components/recipes/MyRecipesList';
import { RecipeGenerator } from '@/components/recipes/RecipeGenerator';
import { UndoCookBanner } from '@/components/recipes/UndoCookBanner';

type RecipeTab = 'generate' | 'mine' | 'history';

const TAB_OPTIONS: ChipOption<RecipeTab>[] = [
  { value: 'generate', label: 'Générer', icon: 'sparkles-outline' },
  { value: 'mine', label: 'Mes recettes', icon: 'book-outline' },
  { value: 'history', label: 'Historique', icon: 'time-outline' },
];

/**
 * Affiche le contenu du sous-onglet choisi.
 * @param tab sous-onglet
 * @returns élément
 */
function renderTab(tab: RecipeTab) {
  if (tab === 'generate') return <RecipeGenerator />;
  if (tab === 'mine') return <MyRecipesList />;
  return <HistoryRecipesList />;
}

/**
 * Écran Recettes.
 * @returns élément
 */
export default function RecipesScreen() {
  const [tab, setTab] = useState<RecipeTab>('generate');
  return (
    <View style={styles.screen}>
      <View style={styles.tabs}>
        <ChipGroup options={TAB_OPTIONS} selected={tab} onSelect={setTab} scrollable />
        <UndoCookBanner />
      </View>
      <View style={styles.body}>{renderTab(tab)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  body: { flex: 1 },
});
