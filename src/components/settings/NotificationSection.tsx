/**
 * Fichier : NotificationSection.tsx
 * Rôle : interrupteur des rappels de péremption (9h00, 2 jours avant la date).
 */
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import * as NotificationService from '@/services/NotificationService';
import { Section } from '@/components/common/Section';
import { SwitchRow } from '@/components/common/SwitchRow';

/**
 * Section notifications.
 * @returns élément
 */
export function NotificationSection() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    NotificationService.isEnabled().then(setEnabled).catch(() => setEnabled(false));
  }, []);

  /**
   * Active ou désactive les rappels.
   * @param value état souhaité
   */
  const toggle = async (value: boolean) => {
    setBusy(true);
    try {
      const applied = await NotificationService.setEnabled(value);
      setEnabled(applied);
      if (value && !applied) {
        Alert.alert('Notifications refusées', 'Autorise les notifications de Frigapp dans les paramètres Android.');
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de modifier les rappels.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section icon="notifications-outline" title="Rappels de péremption">
      <SwitchRow
        label="Rappels quotidiens"
        description="Notification à 9h00 quand un produit arrive à 2 jours de sa date."
        value={enabled}
        disabled={busy}
        onValueChange={(value) => void toggle(value)}
      />
    </Section>
  );
}
