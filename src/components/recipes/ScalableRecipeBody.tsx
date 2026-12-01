/**
 * Fichier : ScalableRecipeBody.tsx
 * Rôle : contenu déplié d'une recette enregistrée ou de l'historique : choix du nombre de
 * personnes, ingrédients recalculés, étapes et boutons "Cuisiné" (avec les doses recalculées).
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import type { CookTarget } from '@/hooks/useCooking';
import type { CookedRecipe } from '@/types/Recipe';
import { scaleIngredients } from '@/utils/RecipeScaling';
import { ServingsStepper } from '@/components/common/ServingsStepper';
import { CookActions } from '@/components/recipes/CookActions';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';

interface ScalableRecipeBodyProps {
  recipe: CookedRecipe;
  onQuickCook: (target: CookTarget) => void;
  onAdjustCook: (target: CookTarget) => void;
}

/**
 * Détail d'une recette adaptable au nombre de personnes.
 * @param props recette (doses prévues) et actions de cuisson
 * @returns élément
 */
export function ScalableRecipeBody({ recipe, onQuickCook, onAdjustCook }: ScalableRecipeBodyProps) {
  const [people, setPeople] = useState(recipe.servings);
  const scaled = useMemo(() => scaleIngredients(recipe.ingredients, recipe.servings, people), [recipe, people]);
  // L'historique garde les doses et le nombre de personnes réellement cuisinés
  const target: CookTarget = { ...recipe, servings: people, ingredients: scaled };
  return (
    <View>
      <ServingsStepper value={people} onChange={setPeople} />
      <RecipeDetails ingredients={scaled} steps={recipe.steps} />
      {scaled.length > 0 ? <CookActions onQuick={() => onQuickCook(target)} onAdjust={() => onAdjustCook(target)} /> : null}
    </View>
  );
}
