/**
 * Fichier : MustUsePicker.tsx
 * Rôle : produits imposés avec quantité (5 maximum), prioritaires sur les autres filtres :
 * une ligne par produit, choix avec recherche, et nettoyage des produits devenus indisponibles.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIMITS } from '@/constants/Config';
import { usePantryItems } from '@/hooks/usePantryItems';
import { usePalette } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import type { MustUseSelection } from '@/types/Recipe';
import { pluralize } from '@/utils/Format';
import { defaultMustUse, isUsableForRecipes, pruneMustUse } from '@/utils/RecipeAvailability';
import { AppButton } from '@/components/common/AppButton';
import { InventoryPicker } from '@/components/recipes/InventoryPicker';
import { MustUseRow } from '@/components/recipes/MustUseRow';

interface MustUsePickerProps {
  selections: MustUseSelection[];
  onChange: (selections: MustUseSelection[]) => void;
}

/**
 * Produits imposés.
 * @param props sélections et action
 * @returns élément
 */
export function MustUsePicker({ selections, onChange }: MustUsePickerProps) {
  const palette = usePalette();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [removedNotice, setRemovedNotice] = useState<string | null>(null);
  // Chargé à l'affichage pour les noms et le nettoyage, rechargé à chaque ouverture du choix
  const loadedItems = usePantryItems(true);
  const pickerItems = usePantryItems(pickerVisible) ?? [];
  const itemsById = useMemo(
    () => new Map([...(loadedItems ?? []), ...pickerItems].map((item) => [item.id, item])),
    [loadedItems, pickerItems],
  );
  const selectedIds = useMemo(() => new Set(selections.map((selection) => selection.itemId)), [selections]);
  const choices = useMemo(
    () => pickerItems.filter((item) => isUsableForRecipes(item) && !selectedIds.has(item.id)),
    [pickerItems, selectedIds],
  );

  // Retire les produits imposés devenus indisponibles (supprimés, épuisés, périmés) et le signale,
  // une seule fois par chargement de l'inventaire
  useEffect(() => {
    if (!loadedItems) return;
    const { kept, removed } = pruneMustUse(selections, loadedItems);
    if (removed === 0) return;
    onChange(kept);
    setRemovedNotice(`${pluralize(removed, 'produit imposé retiré', 'produits imposés retirés')} : épuisé, périmé ou supprimé.`);
  }, [loadedItems]);

  /**
   * Ajoute le produit choisi, avec tout son stock comme quantité proposée.
   * @param item produit
   */
  const add = (item: PantryItem) => {
    setPickerVisible(false);
    setRemovedNotice(null);
    if (!selectedIds.has(item.id)) onChange([...selections, defaultMustUse(item)].slice(0, LIMITS.mustUseMax));
  };

  /**
   * Modifie la quantité d'un produit imposé.
   * @param itemId produit
   * @param quantityText quantité saisie
   */
  const updateQuantity = (itemId: number, quantityText: string) => {
    onChange(selections.map((selection) => (selection.itemId === itemId ? { ...selection, quantityText } : selection)));
  };

  return (
    <View style={styles.container}>
      {removedNotice ? <Text style={[styles.notice, { color: palette.warning }]}>{removedNotice}</Text> : null}
      {selections.map((selection) => {
        const item = itemsById.get(selection.itemId) ?? null;
        return (
          <MustUseRow
            key={selection.itemId}
            name={item?.name ?? 'Produit'}
            item={item}
            quantityText={selection.quantityText}
            onChangeQuantity={(text) => updateQuantity(selection.itemId, text)}
            onRemove={() => onChange(selections.filter((other) => other.itemId !== selection.itemId))}
          />
        );
      })}
      {selections.length < LIMITS.mustUseMax ? (
        <AppButton label="Imposer un produit" icon="add" variant="ghost" onPress={() => setPickerVisible(true)} />
      ) : null}
      <InventoryPicker visible={pickerVisible} items={choices} onSelect={add} onClose={() => setPickerVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  notice: { fontSize: 12 },
});
