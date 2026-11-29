/**
 * Fichier : PantryPickerModal.tsx
 * Rôle : fenêtre "Depuis l'inventaire" de la liste de courses : recherche, choix de plusieurs
 * produits existants (épuisés en premier) et quantité à acheter pour chacun.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import * as ShoppingRepository from '@/database/ShoppingRepository';
import { usePantryItems } from '@/hooks/usePantryItems';
import { useThemedStyles } from '@/hooks/useTheme';
import * as ShoppingService from '@/services/ShoppingService';
import type { ShoppingItem } from '@/types/Shopping';
import { toUserMessage } from '@/utils/Errors';
import { pluralize } from '@/utils/Format';
import { defaultSelection, listPantryForShopping, type ShoppingSelection } from '@/utils/ShoppingSelection';
import { matchesSearch } from '@/utils/TextSearch';
import { AppButton } from '@/components/common/AppButton';
import { ModalSheet } from '@/components/common/ModalSheet';
import { SearchBar } from '@/components/common/SearchBar';
import { StatusMessage } from '@/components/common/StatusMessage';
import { PantrySelectRow } from '@/components/shopping/PantrySelectRow';

interface PantryPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onAdded: (count: number) => void;
}

/**
 * Fenêtre de sélection multiple.
 * @param props visibilité et actions
 * @returns élément
 */
export function PantryPickerModal({ visible, onClose, onAdded }: PantryPickerModalProps) {
  const styles = useThemedStyles(createStyles);
  const items = usePantryItems(visible);
  const [shopping, setShopping] = useState<ShoppingItem[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Map<number, ShoppingSelection>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Repart de zéro à chaque ouverture et relit la liste de courses pour cacher les doublons
  useEffect(() => {
    if (!visible) return;
    setQuery('');
    setSelected(new Map());
    setError(null);
    ShoppingRepository.findAll()
      .then(setShopping)
      .catch(() => setShopping([]));
  }, [visible]);

  const proposed = useMemo(() => listPantryForShopping(items ?? [], shopping), [items, shopping]);
  const visibleItems = useMemo(() => proposed.filter((item) => matchesSearch(item.name, query)), [proposed, query]);

  /**
   * Coche ou décoche un produit (coché = quantité habituelle de son unité).
   * @param item produit
   */
  const toggle = (item: (typeof proposed)[number]) => {
    setSelected((previous) => {
      const next = new Map(previous);
      if (next.has(item.id)) next.delete(item.id);
      else next.set(item.id, defaultSelection(item));
      return next;
    });
  };

  /**
   * Modifie la quantité ou l'unité d'un produit coché.
   * @param id identifiant du produit
   * @param patch champs modifiés
   */
  const update = (id: number, patch: Partial<Pick<ShoppingSelection, 'quantityText' | 'unit'>>) => {
    setSelected((previous) => {
      const current = previous.get(id);
      if (!current) return previous;
      return new Map(previous).set(id, { ...current, ...patch });
    });
  };

  /** Ajoute les produits cochés à la liste de courses. */
  const submit = async () => {
    if (selected.size === 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      onAdded(await ShoppingService.addFromSelection([...selected.values()]));
    } catch (caught) {
      setError(toUserMessage(caught, "Impossible d'ajouter ces produits."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Depuis l'inventaire"
      onClose={onClose}
      footer={
        <AppButton
          label={selected.size === 0 ? 'Coche des produits' : `Ajouter ${pluralize(selected.size, 'produit', 'produits')}`}
          icon="cart-outline"
          variant="primary"
          loading={saving}
          disabled={selected.size === 0}
          onPress={() => void submit()}
        />
      }
    >
      <SearchBar value={query} onChangeText={setQuery} />
      {items === null ? <Text style={styles.hint}>Chargement de l'inventaire...</Text> : null}
      {items !== null && visibleItems.length === 0 ? (
        <Text style={styles.hint}>{proposed.length === 0 ? 'Tous tes produits sont déjà dans la liste.' : 'Aucun produit trouvé.'}</Text>
      ) : null}
      {visibleItems.map((item) => (
        <PantrySelectRow
          key={item.id}
          item={item}
          selection={selected.get(item.id) ?? null}
          onToggle={() => toggle(item)}
          onChange={(patch) => update(item.id, patch)}
        />
      ))}
      <StatusMessage status={error ? { type: 'error', message: error } : null} />
    </ModalSheet>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    hint: { fontSize: 13, color: palette.textMuted },
  });
}
