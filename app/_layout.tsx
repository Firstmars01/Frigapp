/**
 * Fichier : app/_layout.tsx
 * Rôle : layout racine. Applique l'orientation (portrait sur téléphone), initialise la base locale
 * et les notifications, met à jour le widget, applique le thème,
 * puis affiche la navigation (onglets + écran d'accueil de la clé API).
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDatabase } from '@/database/Database';
import { usePalette } from '@/hooks/useTheme';
import { configureNotifications } from '@/services/NotificationService';
import { applyOrientationPolicy } from '@/services/OrientationService';
import { onStockChanged } from '@/services/StockEvents';

/**
 * Prépare la base et les notifications.
 * @returns "ready", "error" ou "loading"
 */
function useAppInitialization(): 'loading' | 'ready' | 'error' {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    (async () => {
      try {
        void applyOrientationPolicy();
        await getDatabase();
        await configureNotifications();
        void onStockChanged();
        setState('ready');
      } catch (error) {
        if (__DEV__) console.warn(error);
        setState('error');
      }
    })();
  }, []);
  return state;
}

/**
 * Layout racine.
 * @returns navigation principale
 */
export default function RootLayout() {
  const palette = usePalette();
  const state = useAppInitialization();

  if (state !== 'ready') {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        {state === 'loading' ? (
          <ActivityIndicator color={palette.primary} size="large" />
        ) : (
          <Text style={{ color: palette.danger }}>Impossible d'ouvrir la base locale. Redémarre l'application.</Text>
        )}
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
