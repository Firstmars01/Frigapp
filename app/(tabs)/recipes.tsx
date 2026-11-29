/**
 * Fichier : app/(tabs)/recipes.tsx
 * Rôle : écran Recettes, avec deux sous-onglets : "Générer" (IA) et "Mes recettes".
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { MyRecipesList } from '@/components/recipes/MyRecipesList';
import { RecipeGenerator } from '@/components/recipes/RecipeGenerator';

type RecipeTab = 'generate' | 'mine';

const TAB_OPTIONS: ChipOption<RecipeTab>[] = [
  { value: 'generate', label: 'Générer', icon: 'sparkles-outline' },
  { value: 'mine', label: 'Mes recettes', icon: 'book-outline' },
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
      <View style={styles.body}>{tab === 'generate' ? <RecipeGenerator /> : <MyRecipesList />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { paddingHorizontal: 16, paddingTop: 12 },
  body: { flex: 1 },
});
