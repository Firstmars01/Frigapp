/**
 * Fichier : ScalableRecipeBody.tsx
 * Rôle : contenu déplié d'une recette enregistrée ou de l'historique : choix du nombre de
 * personnes, ingrédients recalculés, étapes et boutons "Cuisiné" (avec les doses recalculées).
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import type { CookTarget } from '@/hooks/useCooking';
import type { RecipeIngredient } from '@/types/Recipe';
import { scaleIngredients } from '@/utils/RecipeScaling';
import { ServingsStepper } from '@/components/common/ServingsStepper';
import { CookActions } from '@/components/recipes/CookActions';
import { RecipeDetails } from '@/components/recipes/RecipeDetails';

interface ScalableRecipeBodyProps {
  title: string;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  onQuickCook: (target: CookTarget) => void;
  onAdjustCook: (target: CookTarget) => void;
}

/**
 * Détail d'une recette adaptable au nombre de personnes.
 * @param props recette et actions de cuisson
 * @returns élément
 */
export function ScalableRecipeBody({ title, servings, ingredients, steps, onQuickCook, onAdjustCook }: ScalableRecipeBodyProps) {
  const [people, setPeople] = useState(servings);
  const scaled = useMemo(() => scaleIngredients(ingredients, servings, people), [ingredients, servings, people]);
  const target: CookTarget = { title, ingredients: scaled };
  return (
    <View>
      <ServingsStepper value={people} onChange={setPeople} />
      <RecipeDetails ingredients={scaled} steps={steps} />
      {scaled.length > 0 ? <CookActions onQuick={() => onQuickCook(target)} onAdjust={() => onAdjustCook(target)} /> : null}
    </View>
  );
}
