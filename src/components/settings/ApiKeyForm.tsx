/**
 * Fichier : ApiKeyForm.tsx
 * Rôle : saisie masquée de la clé Gemini, testée avant d'être enregistrée de façon chiffrée.
 * Utilisé par l'écran d'accueil et par les Réglages.
 */
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { AI_STUDIO_KEY_URL } from '@/constants/Config';
import * as GeminiService from '@/services/gemini/GeminiService';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { FormField } from '@/components/common/FormField';
import { StatusMessage, type Status } from '@/components/common/StatusMessage';

interface ApiKeyFormProps {
  submitLabel: string;
  onSaved: (result: GeminiService.KeyCheckResult) => void;
}

/**
 * Formulaire de clé API.
 * @param props libellé du bouton et action après enregistrement
 * @returns élément
 */
export function ApiKeyForm({ submitLabel, onSaved }: ApiKeyFormProps) {
  const [key, setKey] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  /** Teste la clé puis l'enregistre si elle fonctionne. */
  const submit = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const result = await GeminiService.verifyAndSaveKey(key);
      setKey('');
      setStatus({ type: 'ok', message: `Clé valide et enregistrée. Modèle : ${result.selectedModel ?? 'aucun'}.` });
      onSaved(result);
    } catch (error) {
      setStatus({ type: 'error', message: toUserMessage(error, 'Vérification impossible. Réessaie.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <FormField
        label="Clé API Google AI Studio (Gemini)"
        value={key}
        onChangeText={setKey}
        placeholder="Colle ta clé ici"
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
        maxLength={256}
      />
      <AppButton label={submitLabel} icon="key-outline" variant="primary" loading={busy} disabled={key.trim() === ''} onPress={() => void submit()} />
      <AppButton label="Obtenir une clé gratuite" icon="open-outline" variant="ghost" onPress={() => void Linking.openURL(AI_STUDIO_KEY_URL)} />
      <StatusMessage status={status} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
});
