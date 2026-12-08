/**
 * Fichier : app/(tabs)/index.tsx
 * Rôle : écran Inventaire, avec formulaire à droite sur tablette en deux colonnes (recherche par nom, filtres par zone, badges de péremption, +/-, édition,
 * suppression, ajout manuel, ajout aux courses des articles épuisés).
 */
import { useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import * as PantryRepository from '@/database/PantryRepository';
import { SIDE_COLUMN_WIDTH } from '@/constants/Layout';
import { useFocusData } from '@/hooks/useFocusData';
import { useLayoutMode } from '@/hooks/useLayoutMode';
import * as InventoryService from '@/services/InventoryService';
import * as ShoppingService from '@/services/ShoppingService';
import { playSound } from '@/services/SoundService';
import type { PantryItem, PantryItemDraft } from '@/types/Pantry';
import { toUserMessage } from '@/utils/Errors';
import { filterItems, type InventoryFilter } from '@/utils/InventoryFilters';
import { draftFromItem, emptyDraft } from '@/utils/PantryDraft';
import { AppButton } from '@/components/common/AppButton';
import { DetailPanel } from '@/components/common/DetailPanel';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchBar } from '@/components/common/SearchBar';
import { ItemFormModal } from '@/components/inventory/ItemFormModal';
import { PantryItemRow } from '@/components/inventory/PantryItemRow';
import { ZoneFilterBar } from '@/components/inventory/ZoneFilterBar';

const NO_ITEMS: PantryItem[] = [];

/**
 * Écran Inventaire.
 * @returns élément
 */
export default function InventoryScreen() {
  const { data: items, error, reload } = useFocusData(PantryRepository.findAll, NO_ITEMS, "Impossible de charger l'inventaire.");
  const [filter, setFilter] = useState<InventoryFilter>('Tous');
  const [query, setQuery] = useState('');
  const { twoColumns } = useLayoutMode();
  const [formVisible, setFormVisible] = useState(false);
  const [editing, setEditing] = useState<PantryItem | null>(null);

  const visibleItems = useMemo(() => filterItems(items, filter, query), [items, filter, query]);
  const formInitial = useMemo(() => (editing ? draftFromItem(editing) : emptyDraft()), [editing]);

  /**
   * Exécute une action puis recharge la liste, avec message en cas d'erreur.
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
   * Ouvre le formulaire (création ou édition).
   * @param item article à modifier, ou null
   */
  const openForm = (item: PantryItem | null) => {
    setEditing(item);
    setFormVisible(true);
  };

  /**
   * Enregistre le formulaire (les erreurs de validation remontent au formulaire).
   * @param draft valeurs saisies
   */
  const submitForm = async (draft: PantryItemDraft) => {
    if (editing) {
      await InventoryService.updateItem(editing.id, draft);
    } else {
      await InventoryService.addItem(draft);
      playSound('productAdded');
    }
    setFormVisible(false);
    await reload();
  };

  /**
   * Demande confirmation avant suppression.
   * @param item article
   */
  const confirmDelete = (item: PantryItem) => {
    Alert.alert('Supprimer ?', item.name, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => void run(async () => {
        await InventoryService.deleteItem(item.id);
        playSound('itemDeleted');
      }) },
    ]);
  };

  /**
   * Ajoute un article épuisé à la liste de courses.
   * @param item article
   */
  const addToShopping = async (item: PantryItem) => {
    try {
      const added = await ShoppingService.addFromPantryItems([item]);
      Alert.alert('Liste de courses', added > 0 ? `${item.name} ajouté.` : `${item.name} est déjà dans la liste.`);
    } catch (caught) {
      Alert.alert('Erreur', toUserMessage(caught, "Ajout impossible."));
    }
  };

  const form = (
    <ItemFormModal
      visible={formVisible}
      title={editing ? 'Modifier le produit' : 'Nouveau produit'}
      initial={formInitial}
      onClose={() => setFormVisible(false)}
      onSubmit={submitForm}
      presentation={twoColumns ? 'panel' : 'modal'}
    />
  );

  return (
    <View style={[styles.screen, twoColumns && styles.row]}>
      <View style={styles.listColumn}>
        <View style={styles.filters}>
          <SearchBar value={query} onChangeText={setQuery} />
          <ZoneFilterBar selected={filter} onSelect={setFilter} />
        </View>
        <FlatList
          data={visibleItems}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon={error ? 'alert-circle-outline' : 'file-tray-outline'}
              title={error ?? (query.trim() ? 'Aucun résultat' : 'Rien ici pour le moment')}
              message={error || query.trim() ? undefined : 'Ajoute un produit manuellement ou via le scanner.'}
            />
          }
          renderItem={({ item }) => (
            <PantryItemRow
              item={item}
              onIncrement={() => void run(() => InventoryService.stepQuantity(item, 1))}
              onDecrement={() => void run(() => InventoryService.stepQuantity(item, -1))}
              onEdit={() => openForm(item)}
              onDelete={() => confirmDelete(item)}
              onAddToShopping={() => void addToShopping(item)}
            />
          )}
        />
        <View style={styles.footer}>
          <AppButton label="Ajout manuel" icon="add" variant="primary" onPress={() => openForm(null)} />
        </View>
      </View>
      {/* Tablette en deux colonnes : formulaire à droite (ou invitation), sinon fenêtre */}
      {twoColumns ? (
        <View style={styles.sideColumn}>
          {formVisible ? form : <DetailPanel emptyText="Touche un produit pour le modifier, ou « Ajout manuel »." />}
        </View>
      ) : (
        form
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  row: { flexDirection: 'row' },
  listColumn: { flex: 1 },
  sideColumn: { width: SIDE_COLUMN_WIDTH + 40 },
  filters: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, gap: 10 },
  list: { padding: 16, gap: 10, flexGrow: 1 },
  footer: { padding: 16, paddingTop: 0 },
});
