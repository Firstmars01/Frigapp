/**
 * Fichier : PhotoCapture.tsx
 * Rôle : prise d'une photo (ticket de caisse ou étagère) encodée en base64 pour l'analyse IA.
 * La photo n'est pas enregistrée dans la galerie.
 */
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CameraView } from 'expo-camera';
import { AppButton } from '@/components/common/AppButton';

interface PhotoCaptureProps {
  busy: boolean;
  onCaptured: (base64: string) => void;
  onError: (error: unknown) => void;
}

/**
 * Vue caméra avec bouton de capture.
 * @param props état d'analyse et callbacks
 * @returns élément
 */
export function PhotoCapture({ busy, onCaptured, onError }: PhotoCaptureProps) {
  const cameraRef = useRef<CameraView>(null);

  /** Prend la photo (qualité réduite : suffisante pour l'IA, plus légère à envoyer). */
  const takePhoto = async () => {
    try {
      const photo = await cameraRef.current?.takePictureAsync({ base64: true, quality: 0.4, exif: false });
      if (photo?.base64) onCaptured(photo.base64);
    } catch (error) {
      onError(error);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <Text style={styles.hint}>Cadre bien le ticket ou l'étagère, avec une bonne lumière</Text>
      <View style={styles.bottom}>
        <AppButton
          label={busy ? 'Analyse en cours...' : 'Prendre la photo'}
          icon="camera-outline"
          variant="primary"
          loading={busy}
          onPress={() => void takePhoto()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden', borderRadius: 16, backgroundColor: '#000' },
  hint: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontSize: 13,
  },
  bottom: { position: 'absolute', bottom: 20, left: 20, right: 20 },
});
