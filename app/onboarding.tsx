/**
 * Fichier : app/onboarding.tsx
 * Rôle : écran d'accueil affiché au démarrage tant qu'aucune clé API n'est enregistrée.
 * Explique comment obtenir une clé Gemini gratuite et permet de la saisir (ou de reporter).
 */
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Palette } from '@/constants/Colors';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { skipForSession } from '@/services/OnboardingState';
import { AppButton } from '@/components/common/AppButton';
import { ApiKeyForm } from '@/components/settings/ApiKeyForm';

const STEPS = [
  'Ouvre Google AI Studio (bouton ci-dessous) avec ton compte Google.',
  'Clique sur "Create API key" : c\'est gratuit, sans carte bancaire.',
  'Copie la clé et colle-la ici.',
];

/**
 * Écran d'accueil de la clé API.
 * @returns élément
 */
export default function OnboardingScreen() {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);

  /** Reporte la saisie et ouvre l'application. */
  const skip = () => {
    skipForSession();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Ionicons name="sparkles-outline" size={48} color={palette.primary} />
        <Text style={styles.title}>Bienvenue sur Frigapp</Text>
        <Text style={styles.text}>
          L'inventaire, le scan de codes-barres et les rappels fonctionnent sans IA. Pour analyser tes tickets et générer des
          recettes, Frigapp utilise Google Gemini avec ta propre clé gratuite.
        </Text>
        <View style={styles.steps}>
          {STEPS.map((step, index) => (
            <Text key={step} style={styles.text}>
              {index + 1}. {step}
            </Text>
          ))}
        </View>
        <ApiKeyForm submitLabel="Tester et enregistrer" onSaved={() => router.replace('/')} />
        <Text style={styles.small}>
          La clé est stockée chiffrée sur ce téléphone uniquement. Selon ta région, l'offre gratuite de certains modèles peut être
          limitée : tu pourras changer de modèle dans les Réglages.
        </Text>
        <AppButton label="Plus tard" variant="ghost" onPress={skip} />
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.background },
    content: { padding: 24, gap: 16 },
    title: { fontSize: 24, fontWeight: '700', color: palette.text },
    text: { fontSize: 15, color: palette.text, lineHeight: 22 },
    steps: { gap: 6, padding: 14, borderRadius: 12, backgroundColor: palette.surfaceAlt },
    small: { fontSize: 12, color: palette.textMuted },
  });
}
