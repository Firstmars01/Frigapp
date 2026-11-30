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

/** Recette à cuisiner : titre (pour l'annulation) et ingrédients aux doses voulues. */
export interface CookTarget {
  title: string;
  ingredients: RecipeIngredient[];
}

interface AdjustRequest {
  target: CookTarget;
  onDone?: () => void;
}

/** Propriétés à passer à CookAdjustModal. */
export interface AdjustModalProps {
  visible: boolean;
  title: string;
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
   * @param target recette à cuisiner
   * @param onDone appelé après une déduction réussie
   */
  const cookQuick = (target: CookTarget, onDone?: () => void) => {
    Alert.alert('Mettre à jour le stock ?', 'Les doses de la recette seront déduites de ton inventaire.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Confirmer',
        onPress: () => {
          if (inFlight.current) return;
          inFlight.current = true;
          CookingService.cookIngredients(target.ingredients, target.title)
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
   * @param target recette à cuisiner
   * @param onDone appelé après une déduction réussie
   */
  const openAdjust = (target: CookTarget, onDone?: () => void) => setAdjust({ target, onDone });

  const adjustModalProps: AdjustModalProps = {
    visible: adjust !== null,
    title: adjust?.target.title ?? '',
    ingredients: adjust?.target.ingredients ?? [],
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
