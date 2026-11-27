/**
 * Fichier : BarcodeScannerView.tsx
 * Rôle : vue caméra qui lit automatiquement les codes-barres EAN/UPC
 * (anti-rebond : un même code n'est pas relu pendant 3 secondes).
 */
import { useCallback, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CameraView, type BarcodeScanningResult } from 'expo-camera';

const SAME_CODE_DELAY_MS = 3000;

interface BarcodeScannerViewProps {
  paused: boolean;
  onBarcode: (code: string) => void;
}

/**
 * Scanner de codes-barres.
 * @param props pause et action à la lecture
 * @returns élément
 */
export function BarcodeScannerView({ paused, onBarcode }: BarcodeScannerViewProps) {
  const lastScan = useRef<{ code: string; at: number } | null>(null);

  /**
   * Filtre les lectures répétées puis transmet le code.
   * @param result résultat de lecture
   */
  const handleScan = useCallback(
    (result: BarcodeScanningResult) => {
      const now = Date.now();
      const previous = lastScan.current;
      if (previous && previous.code === result.data && now - previous.at < SAME_CODE_DELAY_MS) return;
      lastScan.current = { code: result.data, at: now };
      onBarcode(result.data);
    },
    [onBarcode],
  );

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={paused ? undefined : handleScan}
      />
      <View style={styles.frame} pointerEvents="none" />
      <Text style={styles.hint}>Vise le code-barres du produit</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden', borderRadius: 16, backgroundColor: '#000' },
  frame: {
    position: 'absolute',
    top: '30%',
    left: '10%',
    right: '10%',
    height: '25%',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 12,
  },
  hint: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    fontSize: 14,
  },
});
