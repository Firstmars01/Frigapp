/**
 * Fichier : Errors.ts
 * Rôle : erreurs dont le message peut être montré à l'utilisateur, et conversion
 * de toute autre erreur en message générique (aucun détail technique affiché).
 */

/** Erreur dont le message est rédigé pour l'utilisateur. */
export class UserFacingError extends Error {
  readonly isUserFacing = true;

  constructor(message: string) {
    super(message);
    this.name = 'UserFacingError';
    // Garantit le bon fonctionnement de instanceof après transpilation
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Erreur de validation d'une saisie. */
export class ValidationError extends UserFacingError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Indique si une erreur peut être affichée telle quelle.
 * @param error erreur quelconque
 * @returns vrai si l'erreur porte un message destiné à l'utilisateur
 */
function isUserFacing(error: unknown): error is UserFacingError {
  return (
    error instanceof UserFacingError ||
    (typeof error === 'object' && error !== null && (error as { isUserFacing?: unknown }).isUserFacing === true)
  );
}

/**
 * Convertit une erreur en message affichable sans fuite d'informations sensibles.
 * @param error erreur attrapée
 * @param fallback message générique si l'erreur n'est pas destinée à l'utilisateur
 * @returns message à afficher
 */
export function toUserMessage(error: unknown, fallback: string): string {
  if (isUserFacing(error)) return error.message;
  if (__DEV__) console.warn(error);
  return fallback;
}

/**
 * Journalise une erreur non bloquante, en mode développement uniquement (rien en production).
 * @param context description de l'opération
 * @param error erreur
 */
export function logDevError(context: string, error: unknown): void {
  if (__DEV__) console.warn(context, error);
}
