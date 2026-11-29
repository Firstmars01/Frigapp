/**
 * Fichier : useCooking.ts
 * Rôle : enchaînement "J'ai cuisiné" partagé par les recettes générées et enregistrées :
 * confirmation du mode rapide, ouverture de la fenêtre d'ajustement, jingle et bilan final.
 */
import { useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as CookingService from '@/services/CookingService';
import { playSound } from '@/services/SoundService';
import type { RecipeIngredient } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { showCookSummary } from '@/components/recipes/CookSummary';

interface AdjustRequest {
  ingredients: RecipeIngredient[];
  onDone?: () => void;
}

/** Propriétés à passer à CookAdjustModal. */
export interface AdjustModalProps {
  visible: boolean;
  ingredients: RecipeIngredient[];
  onClose: () => void;
  onCooked: (result: CookingService.CookResult) => void;
}

/**
 * Fournit les actions de cuisson et l'état de la fenêtre d'ajustement.
 * @returns cuisson rapide, ouverture de l'ajustement, propriétés de la fenêtre
 */
export function useCooking() {
  const [adjust, setAdjust] = useState<AdjustRequest | null>(null);
  // Empêche une double déduction si l'utilisateur confirme deux fois rapidement
  const inFlight = useRef(false);

  /**
   * Mode rapide : confirmation puis déduction des doses de la recette.
   * @param ingredients ingrédients de la recette
   * @param onDone appelé après une déduction réussie
   */
  const cookQuick = (ingredients: RecipeIngredient[], onDone?: () => void) => {
    Alert.alert('Mettre à jour le stock ?', 'Les doses de la recette seront déduites de ton inventaire.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Confirmer',
        onPress: () => {
          if (inFlight.current) return;
          inFlight.current = true;
          CookingService.cookIngredients(ingredients)
            .then((result) => {
              onDone?.();
              playSound('recipeCooked');
              showCookSummary(result);
            })
            .catch((error: unknown) => Alert.alert('Erreur', toUserMessage(error, 'Mise à jour du stock impossible.')))
            .finally(() => {
              inFlight.current = false;
            });
        },
      },
    ]);
  };

  /**
   * Ouvre la fenêtre d'ajustement.
   * @param ingredients ingrédients de la recette
   * @param onDone appelé après une déduction réussie
   */
  const openAdjust = (ingredients: RecipeIngredient[], onDone?: () => void) => setAdjust({ ingredients, onDone });

  const adjustModalProps: AdjustModalProps = {
    visible: adjust !== null,
    ingredients: adjust?.ingredients ?? [],
    onClose: () => setAdjust(null),
    onCooked: (result) => {
      adjust?.onDone?.();
      setAdjust(null);
      playSound('recipeCooked');
      showCookSummary(result);
    },
  };

  return { cookQuick, openAdjust, adjustModalProps };
}
