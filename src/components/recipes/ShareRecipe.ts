/**
 * Fichier : ShareRecipe.ts
 * Rôle : ouvre le menu de partage Android (SMS, WhatsApp, e-mail...) avec le texte d'une recette.
 */
import { Alert, Share } from 'react-native';
import { formatRecipeForSharing, type ShareableRecipe } from '@/utils/RecipeShare';

/**
 * Partage une recette en texte.
 * @param recipe recette à partager
 */
export function shareRecipe(recipe: ShareableRecipe): void {
  Share.share({ title: recipe.title, message: formatRecipeForSharing(recipe) }).catch(() =>
    Alert.alert('Partage impossible', "Le menu de partage n'a pas pu s'ouvrir."),
  );
}
