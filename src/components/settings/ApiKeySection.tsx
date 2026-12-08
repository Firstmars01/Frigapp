/**
 * Fichier : ApiKeySection.tsx
 * Rôle : section BYOK des Réglages (saisie, test, suppression de la clé, choix du modèle IA).
 */
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useApiKey } from '@/hooks/useApiKey';
import { useThemedStyles } from '@/hooks/useTheme';
import { deleteApiKey } from '@/services/ApiKeyStore';
import * as GeminiService from '@/services/gemini/GeminiService';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup } from '@/components/common/ChipGroup';
import { Section } from '@/components/common/Section';
import { StatusMessage, type Status } from '@/components/common/StatusMessage';
import { ApiKeyForm } from '@/components/settings/ApiKeyForm';

/**
 * Section clé API.
 * @returns élément
 */
export function ApiKeySection() {
  const styles = useThemedStyles(createStyles);
  const { hasKey, refresh } = useApiKey();
  const [models, setModels] = useState<string[]>([]);
  const [currentModel, setCurrentModel] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    GeminiService.getSelectedModel().then(setCurrentModel).catch(() => setCurrentModel(null));
  }, []);

  /**
   * Met à jour l'affichage après un test réussi.
   * @param result modèles disponibles et modèle retenu
   */
  const applyResult = (result: GeminiService.KeyCheckResult) => {
    setModels(result.models);
    setCurrentModel(result.selectedModel);
  };

  /** Teste la clé enregistrée (appel minimal, sans consommer de quota). */
  const testKey = async () => {
    setTesting(true);
    try {
      applyResult(await GeminiService.testStoredKey());
      setStatus({ type: 'ok', message: 'Valide : la clé fonctionne.' });
    } catch (error) {
      setStatus({ type: 'error', message: `Erreur : ${toUserMessage(error, 'test impossible.')}` });
    } finally {
      setTesting(false);
    }
  };

  /** Supprime la clé après confirmation. */
  const confirmDelete = () => {
    Alert.alert('Supprimer la clé ?', 'Les fonctions IA seront désactivées.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => {
          deleteApiKey()
            .then(() => {
              setModels([]);
              setStatus(null);
              return refresh();
            })
            .catch(() => Alert.alert('Erreur', 'Suppression impossible.'));
        },
      },
    ]);
  };

  /**
   * Change le modèle utilisé.
   * @param model nom du modèle
   */
  const chooseModel = (model: string) => {
    GeminiService.selectModel(model, true)
      .then(() => setCurrentModel(model))
      .catch(() => Alert.alert('Erreur', 'Choix du modèle impossible.'));
  };

  return (
    <Section icon="key-outline" title="Clé API IA (gratuite)">
      <Text style={styles.text}>
        {hasKey ? 'Une clé est enregistrée de façon chiffrée sur ce téléphone.' : 'Aucune clé enregistrée : les fonctions IA sont désactivées.'}
      </Text>
      {currentModel ? <Text style={styles.text}>Modèle utilisé : {currentModel}</Text> : null}
      <ApiKeyForm
        submitLabel={hasKey ? 'Remplacer la clé' : 'Tester et enregistrer'}
        onSaved={(result) => {
          applyResult(result);
          void refresh();
        }}
      />
      {hasKey ? (
        <>
          <AppButton label="Tester la clé API" icon="pulse-outline" loading={testing} onPress={() => void testKey()} />
          <AppButton label="Supprimer la clé" icon="trash-outline" variant="danger" onPress={confirmDelete} />
        </>
      ) : null}
      <StatusMessage status={status} />
      {models.length > 0 ? (
        <>
          <Text style={styles.label}>Changer de modèle (si quota atteint)</Text>
          <ChipGroup options={models.map((m) => ({ value: m, label: m }))} selected={currentModel} onSelect={chooseModel} />
        </>
      ) : null}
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
    label: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
  });
}
