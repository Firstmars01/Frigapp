/**
 * Fichier : CameraPermissionGate.tsx
 * Rôle : demande l'accès à la caméra et n'affiche le contenu qu'une fois l'accès accordé.
 */
import type { ReactNode } from 'react';
import { ActivityIndicator, Linking } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';

/**
 * Garde d'autorisation caméra.
 * @param props contenu à protéger
 * @returns contenu, ou écran de demande d'accès
 */
export function CameraPermissionGate({ children }: { children: ReactNode }) {
  const [permission, requestPermission] = useCameraPermissions();

  if (!permission) return <ActivityIndicator style={{ flex: 1 }} />;
  if (permission.granted) return <>{children}</>;

  const canAsk = permission.canAskAgain;
  return (
    <EmptyState
      icon="camera-outline"
      title="Accès à la caméra requis"
      message="La caméra sert à scanner les codes-barres et à photographier tickets ou étagères. Aucune image n'est conservée."
      action={
        <AppButton
          label={canAsk ? 'Autoriser la caméra' : 'Ouvrir les paramètres'}
          icon="camera-outline"
          variant="primary"
          onPress={() => void (canAsk ? requestPermission() : Linking.openSettings())}
        />
      }
    />
  );
}
