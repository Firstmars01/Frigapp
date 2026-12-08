/**
 * Fichier : app/(tabs)/scanner.tsx
 * Rôle : écran Scanner avec deux modes :
 *  - Code-barres (gratuit, sans IA) via Open Food Facts, puis confirmation dans le formulaire ;
 *  - Photo ticket / frigo (IA Vision), puis liste de validation avant ajout groupé.
 */
import { CENTERED_COLUMN } from '@/constants/Layout';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useApiKey } from '@/hooks/useApiKey';
import { useScreenFocus } from '@/hooks/useScreenFocus';
import { usePalette } from '@/hooks/useTheme';
import * as GeminiService from '@/services/gemini/GeminiService';
import * as InventoryService from '@/services/InventoryService';
import { lookupProduct } from '@/services/OpenFoodFactsService';
import { playSound } from '@/services/SoundService';
import type { PantryItemDraft } from '@/types/Pantry';
import { toUserMessage } from '@/utils/Errors';
import { emptyDraft } from '@/utils/PantryDraft';
import { isValidBarcode } from '@/utils/Sanitize';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';
import { EmptyState } from '@/components/common/EmptyState';
import { ItemFormModal } from '@/components/inventory/ItemFormModal';
import { BarcodeScannerView } from '@/components/scanner/BarcodeScannerView';
import { CameraPermissionGate } from '@/components/scanner/CameraPermissionGate';
import { DetectedItemsList, type DetectedRow } from '@/components/scanner/DetectedItemsList';
import { PhotoCapture } from '@/components/scanner/PhotoCapture';

type ScanMode = 'barcode' | 'photo';

const MODE_OPTIONS: ChipOption<ScanMode>[] = [
  { value: 'barcode', label: 'Code-barres', icon: 'barcode-outline' },
  { value: 'photo', label: 'Photo ticket / frigo (IA)', icon: 'camera-outline' },
];

/**
 * Écran Scanner.
 * @returns élément
 */
export default function ScannerScreen() {
  const palette = usePalette();
  const focused = useScreenFocus();
  const { hasKey } = useApiKey();
  const [mode, setMode] = useState<ScanMode>('barcode');

  // Mode code-barres
  const [lookingUp, setLookingUp] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [formInitial, setFormInitial] = useState<PantryItemDraft>(emptyDraft());
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Mode photo
  const [analyzing, setAnalyzing] = useState(false);
  const [rows, setRows] = useState<DetectedRow[] | null>(null);
  const [savingRows, setSavingRows] = useState(false);

  /**
   * Ouvre le formulaire pré-rempli.
   * @param draft valeurs initiales
   * @param notice message d'information
   */
  const openForm = (draft: PantryItemDraft, notice: string) => {
    setFormInitial(draft);
    setFormNotice(notice);
    setFormVisible(true);
  };

  /**
   * Recherche le produit scanné sur Open Food Facts.
   * @param code code-barres lu
   */
  const handleBarcode = useCallback(async (code: string) => {
    if (!isValidBarcode(code)) return;
    setLookingUp(true);
    try {
      const product = await lookupProduct(code);
      if (product) {
        openForm(
          emptyDraft({ name: product.name, category: product.suggestedCategory, imageUrl: product.imageUrl, barcode: code }),
          'Produit trouvé sur Open Food Facts. Vérifie la zone, la quantité et la date.',
        );
      } else {
        openForm(emptyDraft({ barcode: code }), 'Produit inconnu : complète la fiche manuellement.');
      }
    } catch (error) {
      openForm(emptyDraft({ barcode: code }), toUserMessage(error, 'Recherche impossible : saisie manuelle.'));
    } finally {
      setLookingUp(false);
    }
  }, []);

  /**
   * Enregistre le produit confirmé.
   * @param draft valeurs du formulaire
   */
  const submitForm = async (draft: PantryItemDraft) => {
    await InventoryService.addItem(draft);
    playSound('productAdded');
    setFormVisible(false);
    Alert.alert('Ajouté', `${draft.name.trim()} a été ajouté à l'inventaire.`);
  };

  /**
   * Envoie la photo à l'IA et prépare la liste de validation.
   * @param base64 image encodée
   */
  const handlePhoto = async (base64: string) => {
    setAnalyzing(true);
    try {
      const detected = await GeminiService.analyzePhoto(base64);
      if (detected.length === 0) {
        Alert.alert('Aucun produit détecté', 'Réessaie avec une photo plus nette et mieux éclairée.');
        return;
      }
      setRows(
        detected.map((item, index) => ({
          key: String(index),
          selected: true,
          name: item.name,
          category: item.category,
          quantityText: String(item.quantity),
          unit: item.unit,
        })),
      );
    } catch (error) {
      Alert.alert('Analyse impossible', toUserMessage(error, 'Une erreur est survenue. Réessaie.'));
    } finally {
      setAnalyzing(false);
    }
  };

  /** Ajoute en une fois les produits cochés. */
  const confirmRows = async () => {
    if (!rows) return;
    setSavingRows(true);
    try {
      const drafts = rows
        .filter((row) => row.selected)
        .map((row) => emptyDraft({ name: row.name, category: row.category, quantityText: row.quantityText, unit: row.unit }));
      const count = await InventoryService.addItemsBatch(drafts);
      // Un seul son pour tout le groupe
      if (count > 0) playSound('productAdded');
      setRows(null);
      Alert.alert('Produits ajoutés', `${count} produit(s) ajouté(s). Pense à renseigner les dates de péremption dans l'inventaire.`);
    } catch (error) {
      Alert.alert('Ajout impossible', toUserMessage(error, 'Une erreur est survenue.'));
    } finally {
      setSavingRows(false);
    }
  };

  /**
   * Contenu du mode photo selon l'état (clé absente, validation, caméra).
   * @returns élément
   */
  const renderPhotoMode = () => {
    if (!hasKey) {
      return (
        <EmptyState
          icon="key-outline"
          title="Clé API requise"
          message="Le scan de ticket utilise l'IA Gemini. Ajoute ta clé gratuite dans les Réglages."
          action={<AppButton label="Ouvrir les Réglages" icon="settings-outline" variant="primary" onPress={() => router.push('/settings')} />}
        />
      );
    }
    if (rows) {
      return (
        <DetectedItemsList
          rows={rows}
          saving={savingRows}
          onChange={setRows}
          onConfirm={() => void confirmRows()}
          onCancel={() => setRows(null)}
        />
      );
    }
    return (
      <CameraPermissionGate>
        {focused ? (
          <PhotoCapture
            busy={analyzing}
            onCaptured={(base64) => void handlePhoto(base64)}
            onError={(error) => Alert.alert('Photo impossible', toUserMessage(error, 'La caméra a rencontré un problème.'))}
          />
        ) : null}
      </CameraPermissionGate>
    );
  };

  return (
    <View style={styles.screen}>
      <ChipGroup options={MODE_OPTIONS} selected={mode} onSelect={setMode} scrollable />
      <View style={styles.body}>
        {mode === 'barcode' ? (
          <CameraPermissionGate>
            {focused ? <BarcodeScannerView paused={formVisible || lookingUp} onBarcode={(code) => void handleBarcode(code)} /> : null}
            {lookingUp ? <ActivityIndicator style={styles.loader} color={palette.primary} size="large" /> : null}
          </CameraPermissionGate>
        ) : (
          renderPhotoMode()
        )}
      </View>
      <ItemFormModal
        visible={formVisible}
        title="Confirmer le produit"
        initial={formInitial}
        notice={formNotice}
        onClose={() => setFormVisible(false)}
        onSubmit={submitForm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Colonne centrée et limitée en largeur sur tablette
  screen: { flex: 1, padding: 16, gap: 12, ...CENTERED_COLUMN },
  body: { flex: 1 },
  loader: { position: 'absolute', top: '45%', alignSelf: 'center' },
});
