/**
 * Fichier : app/(tabs)/settings.tsx
 * Rôle : écran Réglages (clé API BYOK, rappels de péremption, sauvegarde locale).
 */
import { ScrollView, StyleSheet } from 'react-native';
import { ApiKeySection } from '@/components/settings/ApiKeySection';
import { BackupSection } from '@/components/settings/BackupSection';
import { NotificationSection } from '@/components/settings/NotificationSection';
import { SoundSection } from '@/components/settings/SoundSection';
import { UtensilSection } from '@/components/settings/UtensilSection';

/**
 * Écran Réglages.
 * @returns élément
 */
export default function SettingsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ApiKeySection />
      <UtensilSection />
      <NotificationSection />
      <SoundSection />
      <BackupSection />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 40 },
});
