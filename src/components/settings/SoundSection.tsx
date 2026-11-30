/**
 * Fichier : SoundSection.tsx
 * Rôle : Réglages > Sons : interrupteur général et choix d'un son personnel (depuis le téléphone)
 * pour chaque moment de l'app. Sans son choisi : silence.
 */
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { SOUND_SLOTS, type SoundSlot } from '@/constants/Sounds';
import * as SoundService from '@/services/SoundService';
import { toUserMessage } from '@/utils/Errors';
import { Section } from '@/components/common/Section';
import { SwitchRow } from '@/components/common/SwitchRow';
import { SoundSlotRow } from '@/components/settings/SoundSlotRow';

const NONE_CONFIGURED: Record<SoundSlot, boolean> = { recipeStart: false, recipeCooked: false, productAdded: false, itemDeleted: false };

/**
 * Section sons.
 * @returns élément
 */
export function SoundSection() {
  const [enabled, setEnabled] = useState(true);
  const [configured, setConfigured] = useState<Record<SoundSlot, boolean>>(NONE_CONFIGURED);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    SoundService.isEnabled().then(setEnabled).catch(() => setEnabled(true));
    SoundService.getConfiguredSlots().then(setConfigured).catch(() => setConfigured(NONE_CONFIGURED));
  }, []);

  /**
   * Exécute une action sur les sons, puis rafraîchit l'affichage.
   * @param action opération
   * @param fallback message d'erreur par défaut
   */
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    try {
      await action();
      setConfigured(await SoundService.getConfiguredSlots());
    } catch (caught) {
      Alert.alert('Sons', toUserMessage(caught, fallback));
    } finally {
      setBusy(false);
    }
  };

  /**
   * Choisit un son puis le fait écouter.
   * @param slot emplacement
   */
  const pick = (slot: SoundSlot) =>
    void run(async () => {
      if (await SoundService.pickSound(slot)) SoundService.previewSound(slot);
    }, "Impossible d'utiliser ce fichier.");

  /**
   * Retire un son après confirmation.
   * @param slot emplacement
   */
  const confirmClear = (slot: SoundSlot) => {
    Alert.alert('Retirer ce son ?', 'Ce moment deviendra silencieux.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Retirer', style: 'destructive', onPress: () => void run(() => SoundService.clearSound(slot), 'Suppression impossible.') },
    ]);
  };

  return (
    <Section icon="musical-notes-outline" title="Sons">
      <SwitchRow
        label="Activer les sons"
        description="Tes propres sons (mp3, wav, ogg ou m4a, 2 Mo max, coupés après 5 s). Joués même en mode silencieux."
        value={enabled}
        disabled={busy}
        onValueChange={(value) => void run(async () => {
          await SoundService.setEnabled(value);
          setEnabled(value);
        }, 'Impossible de modifier le réglage des sons.')}
      />
      {SOUND_SLOTS.map((slot) => (
        <SoundSlotRow
          key={slot}
          slot={slot}
          configured={configured[slot]}
          busy={busy}
          onPick={() => pick(slot)}
          onPreview={() => SoundService.previewSound(slot)}
          onClear={() => confirmClear(slot)}
        />
      ))}
    </Section>
  );
}
