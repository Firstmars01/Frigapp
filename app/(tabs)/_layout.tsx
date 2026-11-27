/**
 * Fichier : app/(tabs)/_layout.tsx
 * Rôle : barre d'onglets du bas (Inventaire, Scanner, Recettes IA, Courses, Réglages).
 * Redirige vers l'écran d'accueil si aucune clé API n'est enregistrée au démarrage.
 */
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import type { IconName } from '@/constants/Categories';
import { useApiKey } from '@/hooks/useApiKey';
import { usePalette } from '@/hooks/useTheme';
import { wasSkipped } from '@/services/OnboardingState';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Inventaire', icon: 'file-tray-full-outline' },
  { name: 'scanner', title: 'Scanner', icon: 'scan-outline' },
  { name: 'recipes', title: 'Recettes IA', icon: 'restaurant-outline' },
  { name: 'shopping', title: 'Courses', icon: 'cart-outline' },
  { name: 'settings', title: 'Réglages', icon: 'settings-outline' },
];

/**
 * Layout des onglets.
 * @returns navigation par onglets
 */
export default function TabsLayout() {
  const palette = usePalette();
  const { hasKey, loading } = useApiKey();

  if (loading) return null;
  if (!hasKey && !wasSkipped()) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.surface },
        headerTintColor: palette.text,
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
        sceneStyle: { backgroundColor: palette.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            // La couleur fournie peut être null dans les types récents : on garantit une chaîne
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={tab.icon} color={typeof color === 'string' ? color : palette.textMuted} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
