/**
 * Fichier : OnboardingState.ts
 * Rôle : mémorise (en mémoire uniquement) que l'utilisateur a choisi "Plus tard"
 * sur l'écran de clé API. L'écran réapparaît au prochain démarrage tant qu'aucune clé n'est enregistrée.
 */

let skippedThisSession = false;

/**
 * Note que l'utilisateur a reporté la saisie de la clé.
 */
export function skipForSession(): void {
  skippedThisSession = true;
}

/**
 * Indique si l'écran d'accueil a été reporté pendant cette session.
 * @returns vrai si reporté
 */
export function wasSkipped(): boolean {
  return skippedThisSession;
}
