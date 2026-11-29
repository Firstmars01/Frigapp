/**
 * Fichier : BackupSection.tsx
 * Rôle : export et import de la sauvegarde JSON (changement de téléphone).
 */
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';
import { exportBackup, importBackup } from '@/services/backup/BackupService';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { Section } from '@/components/common/Section';

/**
 * Section sauvegarde.
 * @returns élément
 */
export function BackupSection() {
  const styles = useThemedStyles(createStyles);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  /** Exporte toutes les données. */
  const runExport = async () => {
    setBusy('export');
    try {
      await exportBackup();
    } catch (error) {
      Alert.alert('Export impossible', toUserMessage(error, 'Une erreur est survenue.'));
    } finally {
      setBusy(null);
    }
  };

  /** Importe et fusionne une sauvegarde. */
  const runImport = async () => {
    setBusy('import');
    try {
      const summary = await importBackup();
      if (summary) {
        Alert.alert(
          'Import terminé',
          `Articles ajoutés : ${summary.pantryAdded}\nRecettes ajoutées : ${summary.recipesAdded}\nCourses ajoutées : ${summary.shoppingAdded}\nIgnorés (doublons ou invalides) : ${summary.ignored}`,
        );
      }
    } catch (error) {
      Alert.alert('Import impossible', toUserMessage(error, 'Une erreur est survenue.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section icon="save-outline" title="Sauvegarde locale">
      <Text style={styles.text}>
        L'export crée un fichier JSON (inventaire, recettes, courses). La clé API n'est jamais incluse. L'import fusionne sans créer de doublons.
      </Text>
      <AppButton label="Exporter" icon="share-outline" loading={busy === 'export'} disabled={busy !== null} onPress={() => void runExport()} />
      <AppButton label="Importer" icon="download-outline" loading={busy === 'import'} disabled={busy !== null} onPress={() => void runImport()} />
    </Section>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    text: { fontSize: 14, color: palette.textMuted },
  });
}
