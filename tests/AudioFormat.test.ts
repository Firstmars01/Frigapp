/**
 * Fichier : AudioFormat.test.ts
 * Rôle : tests de la vérification des fichiers son choisis par l'utilisateur
 * (format reconnu par son contenu réel, taille maximale).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectAudioFormat, parseSoundSetting, validateSoundFile } from '@/utils/AudioFormat';

/**
 * Construit un en-tête de fichier à partir de texte et d'octets.
 * @param parts morceaux (texte ASCII ou octets)
 * @returns octets
 */
function header(...parts: (string | number[])[]): Uint8Array {
  const bytes: number[] = [];
  for (const part of parts) {
    if (typeof part === 'string') for (const char of part) bytes.push(char.charCodeAt(0));
    else bytes.push(...part);
  }
  while (bytes.length < 16) bytes.push(0);
  return Uint8Array.from(bytes);
}

test('reconnaît les formats par leur contenu', () => {
  assert.equal(detectAudioFormat(header('RIFF', [1, 2, 3, 4], 'WAVE')), 'wav');
  assert.equal(detectAudioFormat(header('OggS')), 'ogg');
  assert.equal(detectAudioFormat(header('ID3')), 'mp3');
  assert.equal(detectAudioFormat(header([0xff, 0xfb, 0x90])), 'mp3');
  assert.equal(detectAudioFormat(header([0, 0, 0, 32], 'ftypM4A ')), 'm4a');
});

test('refuse un fichier qui n est pas du son, même renommé', () => {
  assert.equal(detectAudioFormat(header('%PDF-1.7')), null);
  assert.equal(detectAudioFormat(header('MZ')), null);
  assert.equal(detectAudioFormat(header('RIFF', [1, 2, 3, 4], 'AVI ')), null);
  assert.equal(detectAudioFormat(new Uint8Array([0x49, 0x44])), null);
});

test('valide taille et format', () => {
  assert.equal(validateSoundFile({ size: 1000, header: header('OggS') }), 'ogg');
  assert.throws(() => validateSoundFile({ size: 3 * 1024 * 1024, header: header('OggS') }), /2 Mo/);
  assert.throws(() => validateSoundFile({ size: 0, header: header('OggS') }), /vide/);
  assert.throws(() => validateSoundFile({ size: 1000, header: header('%PDF') }), /mp3, wav, ogg ou m4a/);
});

test('lit le réglage enregistré, aucun son si absent ou inconnu', () => {
  assert.equal(parseSoundSetting('mp3'), 'mp3');
  assert.equal(parseSoundSetting(null), null);
  assert.equal(parseSoundSetting(''), null);
  assert.equal(parseSoundSetting('exe'), null);
});
