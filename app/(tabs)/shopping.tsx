/**
 * Fichier : app/(tabs)/shopping.tsx
 * Rôle : écran Liste de courses (ajout, cochage, suppression, rangement des achats dans l'inventaire).
 */
import { CENTERED_COLUMN } from '@/constants/Layout';
import { useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import * as ShoppingRepository from '@/database/ShoppingRepository';
import { useFocusData } from '@/hooks/useFocusData';
import * as ShoppingService from '@/services/ShoppingService';
import { playSound } from '@/services/SoundService';
import type { ShoppingDraft, ShoppingItem } from '@/types/Shopping';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { EmptyState } from '@/components/common/EmptyState';
import { PantryPickerModal } from '@/components/shopping/PantryPickerModal';
import { ShoppingFormModal } from '@/components/shopping/ShoppingFormModal';
import { ShoppingItemRow } from '@/components/shopping/ShoppingItemRow';

const NO_ITEMS: ShoppingItem[] = [];

/**
 * Écran Courses.
 * @returns élément
 */
export default function ShoppingScreen() {
  const { data: items, error, reload } = useFocusData(ShoppingRepository.findAll, NO_ITEMS, 'Impossible de charger la liste.');
  const [formVisible, setFormVisible] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [storing, setStoring] = useState(false);
  const checkedCount = items.filter((item) => item.isChecked).length;

  /**
   * Exécute une action puis recharge la liste.
   * @param action opération
   */
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await reload();
    } catch (caught) {
      Alert.alert('Erreur', toUserMessage(caught, 'Action impossible.'));
    }
  };

  /**
   * Ajoute un produit (les erreurs de validation remontent au formulaire).
   * @param draft valeurs saisies
   */
  const submitForm = async (draft: ShoppingDraft) => {
    const outcome = await ShoppingService.addManual(draft);
    setFormVisible(false);
    await reload();
    if (outcome === 'exists') Alert.alert('Déjà dans la liste', 'Ce produit est déjà à acheter.');
  };

  /** Demande d'où vient le produit à ajouter : nouveau ou déjà connu de l'inventaire. */
  const chooseAddMode = () => {
    Alert.alert('Ajouter aux courses', 'Quel produit veux-tu ajouter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Nouveau produit', onPress: () => setFormVisible(true) },
      { text: "Depuis l'inventaire", onPress: () => setPickerVisible(true) },
    ]);
  };

  /**
   * Ferme la fenêtre "Depuis l'inventaire" après l'ajout et recharge la liste.
   * @param count nombre de produits ajoutés
   */
  const handlePantryAdded = async (count: number) => {
    setPickerVisible(false);
    await reload();
    if (count === 0) Alert.alert('Déjà dans la liste', 'Ces produits sont déjà à acheter.');
  };

  /** Range les produits cochés dans l'inventaire. */
  const storeChecked = async () => {
    setStoring(true);
    try {
      const count = await ShoppingService.storeCheckedItems();
      if (count > 0) playSound('productAdded');
      await reload();
      Alert.alert('Rangé', `${count} produit(s) ajouté(s) à l'inventaire. Pense à renseigner les dates de péremption.`);
    } catch (caught) {
      Alert.alert('Erreur', toUserMessage(caught, 'Rangement impossible.'));
    } finally {
      setStoring(false);
    }
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState
            icon={error ? 'alert-circle-outline' : 'cart-outline'}
            title={error ?? 'Liste de courses vide'}
            message={error ? undefined : "Appuie sur Ajouter : nouveau produit ou produit déjà dans ton inventaire."}
          />
        }
        renderItem={({ item }) => (
          <ShoppingItemRow
            item={item}
            onToggle={() => void run(() => ShoppingService.toggleChecked(item.id, !item.isChecked))}
            onDelete={() => void run(async () => {
              await ShoppingService.removeItem(item.id);
              playSound('itemDeleted');
            })}
          />
        )}
      />
      <View style={styles.footer}>
        {checkedCount > 0 ? (
          <AppButton
            label={`Ranger les ${checkedCount} produit(s) coché(s)`}
            icon="file-tray-full-outline"
            variant="primary"
            loading={storing}
            onPress={() => void storeChecked()}
          />
        ) : null}
        <AppButton label="Ajouter" icon="add" onPress={chooseAddMode} />
      </View>
      <ShoppingFormModal visible={formVisible} onClose={() => setFormVisible(false)} onSubmit={submitForm} />
      <PantryPickerModal visible={pickerVisible} onClose={() => setPickerVisible(false)} onAdded={(count) => void handlePantryAdded(count)} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Colonne centrée et limitée en largeur sur tablette
  screen: { flex: 1, ...CENTERED_COLUMN },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  footer: { padding: 16, paddingTop: 0, gap: 8 },
});
