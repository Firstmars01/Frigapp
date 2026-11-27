/**
 * Fichier : app/(tabs)/recipes.tsx
 * Rôle : écran Recettes IA, avec deux sous-onglets : "Générer" et "Favoris".
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { FavoriteRecipesList } from '@/components/recipes/FavoriteRecipesList';
import { RecipeGenerator } from '@/components/recipes/RecipeGenerator';

type RecipeTab = 'generate' | 'favorites';

const TAB_OPTIONS: ChipOption<RecipeTab>[] = [
  { value: 'generate', label: 'Générer', icon: 'sparkles-outline' },
  { value: 'favorites', label: 'Favoris', icon: 'bookmark-outline' },
];

/**
 * Écran Recettes.
 * @returns élément
 */
export default function RecipesScreen() {
  const [tab, setTab] = useState<RecipeTab>('generate');
  return (
    <View style={styles.screen}>
      <View style={styles.tabs}>
        <ChipGroup options={TAB_OPTIONS} selected={tab} onSelect={setTab} />
      </View>
      <View style={styles.body}>{tab === 'generate' ? <RecipeGenerator /> : <FavoriteRecipesList />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { paddingHorizontal: 16, paddingTop: 12 },
  body: { flex: 1 },
});
