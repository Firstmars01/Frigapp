/**
 * Fichier : AudioFormat.ts
 * Rôle : vérification d'un fichier son choisi par l'utilisateur : format reconnu d'après ses
 * premiers octets (un fichier renommé en .mp3 est refusé) et taille maximale.
 */
import { AUDIO_FORMATS, SOUND_LIMITS, type AudioFormat } from '@/constants/Sounds';
import { ValidationError } from '@/utils/Errors';

/**
 * Compare des octets à un texte ASCII à une position donnée.
 * @param bytes octets du fichier
 * @param offset position de départ
 * @param text texte attendu
 * @returns vrai si identique
 */
function matchesAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) return false;
  for (let index = 0; index < text.length; index++) {
    if (bytes[offset + index] !== text.charCodeAt(index)) return false;
  }
  return true;
}

/**
 * Reconnaît le format d'un fichier son à partir de son en-tête.
 * @param bytes premiers octets du fichier (12 minimum)
 * @returns format, ou null si ce n'est pas un son accepté
 */
export function detectAudioFormat(bytes: Uint8Array): AudioFormat | null {
  if (matchesAscii(bytes, 0, 'RIFF') && matchesAscii(bytes, 8, 'WAVE')) return 'wav';
  if (matchesAscii(bytes, 0, 'OggS')) return 'ogg';
  if (matchesAscii(bytes, 0, 'ID3')) return 'mp3';
  // Trame MP3 sans étiquette : 11 bits de synchronisation à 1
  if (bytes.length >= 2 && bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0) return 'mp3';
  if (matchesAscii(bytes, 4, 'ftyp')) return 'm4a';
  return null;
}

/**
 * Valide un fichier son avant de le copier dans l'app.
 * @param file taille totale et premiers octets
 * @returns format reconnu
 * @throws ValidationError avec un message clair
 */
export function validateSoundFile(file: { size: number; header: Uint8Array }): AudioFormat {
  if (file.size <= 0) throw new ValidationError('Le fichier est vide.');
  if (file.size > SOUND_LIMITS.maxBytes) throw new ValidationError('Fichier trop lourd (2 Mo maximum).');
  const format = detectAudioFormat(file.header);
  if (!format) throw new ValidationError('Format non reconnu : choisis un fichier mp3, wav, ogg ou m4a.');
  return format;
}

/**
 * Lit le format enregistré pour un emplacement de son.
 * @param value valeur enregistrée
 * @returns format, ou null si aucun son personnel (silence)
 */
export function parseSoundSetting(value: string | null): AudioFormat | null {
  return (AUDIO_FORMATS as readonly string[]).includes(value ?? '') ? (value as AudioFormat) : null;
}
