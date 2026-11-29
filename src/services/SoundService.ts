/**
 * Fichier : SoundService.ts
 * Rôle : sons personnels choisis par l'utilisateur sur son téléphone (un par moment : recette
 * lancée, recette cuisinée, produit ajouté), copiés dans le stockage privé de l'app.
 * Sans son choisi : silence. Un son ne doit jamais bloquer ni faire échouer une action.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { SETTING_KEYS } from '@/constants/Config';
import { AUDIO_FORMATS, SOUND_LIMITS, SOUND_SLOTS, type AudioFormat, type SoundSlot } from '@/constants/Sounds';
import * as SettingsRepository from '@/database/SettingsRepository';
import { parseSoundSetting, validateSoundFile } from '@/utils/AudioFormat';
import { ValidationError } from '@/utils/Errors';
import { parseEnabledSetting, serializeEnabledSetting } from '@/utils/SettingValues';

// Un lecteur par emplacement, réutilisé tant que le son ne change pas
const players = new Map<SoundSlot, AudioPlayer>();
const stopTimers = new Map<SoundSlot, ReturnType<typeof setTimeout>>();
const formatCache = new Map<SoundSlot, AudioFormat | null>();
let enabledCache: boolean | null = null;
let audioModeReady = false;

/**
 * Nom du réglage qui mémorise le format du son d'un emplacement.
 * @param slot emplacement (valeur fixe du code)
 * @returns clé de réglage
 */
function settingKey(slot: SoundSlot): string {
  return `sound_${slot}`;
}

/**
 * Dossier privé des sons personnels.
 * @returns dossier
 */
function soundsDirectory(): Directory {
  return new Directory(Paths.document, 'sounds');
}

/**
 * Fichier d'un emplacement. Le nom est fixé par l'app, jamais repris du fichier choisi.
 * @param slot emplacement
 * @param format format du son
 * @returns fichier
 */
function soundFile(slot: SoundSlot, format: AudioFormat): File {
  return new File(soundsDirectory(), `${slot}.${format}`);
}

/**
 * Libère le lecteur d'un emplacement (avant remplacement ou suppression du son).
 * @param slot emplacement
 */
function releasePlayer(slot: SoundSlot): void {
  const timer = stopTimers.get(slot);
  if (timer) clearTimeout(timer);
  stopTimers.delete(slot);
  players.get(slot)?.remove();
  players.delete(slot);
}

/**
 * Supprime les fichiers d'un emplacement, quel que soit leur format.
 * @param slot emplacement
 */
function deleteSlotFiles(slot: SoundSlot): void {
  for (const format of AUDIO_FORMATS) {
    const file = soundFile(slot, format);
    if (file.exists) file.delete();
  }
}

/**
 * Indique si les sons sont activés (activés par défaut).
 * @returns vrai si activés
 */
export async function isEnabled(): Promise<boolean> {
  if (enabledCache === null) {
    enabledCache = parseEnabledSetting(await SettingsRepository.getSetting(SETTING_KEYS.soundsEnabled), true);
  }
  return enabledCache;
}

/**
 * Active ou coupe tous les sons.
 * @param enabled état souhaité
 */
export async function setEnabled(enabled: boolean): Promise<void> {
  await SettingsRepository.setSetting(SETTING_KEYS.soundsEnabled, serializeEnabledSetting(enabled));
  enabledCache = enabled;
}

/**
 * Format du son personnel d'un emplacement.
 * @param slot emplacement
 * @returns format, ou null si aucun son (silence)
 */
export async function getSlotFormat(slot: SoundSlot): Promise<AudioFormat | null> {
  if (!formatCache.has(slot)) {
    formatCache.set(slot, parseSoundSetting(await SettingsRepository.getSetting(settingKey(slot))));
  }
  return formatCache.get(slot) ?? null;
}

/**
 * Indique, pour chaque emplacement, si un son personnel est choisi.
 * @returns emplacements configurés
 */
export async function getConfiguredSlots(): Promise<Record<SoundSlot, boolean>> {
  const entries = await Promise.all(SOUND_SLOTS.map(async (slot) => [slot, (await getSlotFormat(slot)) !== null] as const));
  return Object.fromEntries(entries) as Record<SoundSlot, boolean>;
}

/**
 * Fait choisir un fichier son sur le téléphone, le vérifie et le copie dans l'app.
 * @param slot emplacement à remplir
 * @returns vrai si un son a été enregistré, faux si l'utilisateur a annulé
 * @throws ValidationError si le fichier est trop lourd ou n'est pas un son accepté
 */
export async function pickSound(slot: SoundSlot): Promise<boolean> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true, multiple: false });
  const asset = picked.canceled ? undefined : picked.assets[0];
  if (!asset) return false;
  const source = new File(asset.uri);
  try {
    // Taille vérifiée avant toute lecture du contenu
    if ((asset.size ?? source.size) > SOUND_LIMITS.maxBytes) throw new ValidationError('Fichier trop lourd (2 Mo maximum).');
    const bytes = await source.bytes();
    const format = validateSoundFile({ size: bytes.length, header: bytes.subarray(0, 16) });

    releasePlayer(slot);
    deleteSlotFiles(slot);
    const directory = soundsDirectory();
    if (!directory.exists) directory.create({ intermediates: true });
    source.copy(soundFile(slot, format));
    await SettingsRepository.setSetting(settingKey(slot), format);
    formatCache.set(slot, format);
    return true;
  } finally {
    // La copie temporaire faite par le sélecteur n'est plus utile
    if (source.exists) source.delete();
  }
}

/**
 * Retire le son personnel d'un emplacement (retour au silence).
 * @param slot emplacement
 */
export async function clearSound(slot: SoundSlot): Promise<void> {
  releasePlayer(slot);
  deleteSlotFiles(slot);
  await SettingsRepository.setSetting(settingKey(slot), '');
  formatCache.set(slot, null);
}

/**
 * Joue le son d'un emplacement (5 secondes maximum).
 * @param slot emplacement
 * @param ignoreSwitch vrai pour l'écoute depuis les Réglages, même si les sons sont coupés
 */
async function playSafely(slot: SoundSlot, ignoreSwitch: boolean): Promise<void> {
  try {
    if (!ignoreSwitch && !(await isEnabled())) return;
    const format = await getSlotFormat(slot);
    if (!format) return;
    const file = soundFile(slot, format);
    if (!file.exists) return;
    if (!audioModeReady) {
      // Joue même en mode silencieux et se mélange à la musique en cours sans la couper
      await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false });
      audioModeReady = true;
    }
    let player = players.get(slot);
    if (!player) {
      player = createAudioPlayer({ uri: file.uri });
      players.set(slot, player);
    }
    const previousTimer = stopTimers.get(slot);
    if (previousTimer) clearTimeout(previousTimer);
    await player.seekTo(0);
    player.play();
    // Coupe les sons trop longs
    const current = player;
    stopTimers.set(slot, setTimeout(() => current.pause(), SOUND_LIMITS.maxPlayMilliseconds));
  } catch {
    // Volontairement ignoré : l'absence de son ne doit pas gêner l'utilisateur
  }
}

/**
 * Lance le son d'un moment de l'app, sans attendre (n'interrompt jamais l'action en cours).
 * @param slot emplacement
 */
export function playSound(slot: SoundSlot): void {
  void playSafely(slot, false);
}

/**
 * Fait écouter le son d'un emplacement depuis les Réglages.
 * @param slot emplacement
 */
export function previewSound(slot: SoundSlot): void {
  void playSafely(slot, true);
}
