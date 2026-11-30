/**
 * Fichier : MustUsePicker.tsx
 * Rôle : choix de 1 à 3 produits de l'inventaire que les recettes doivent utiliser
 * (pastilles retirables + fenêtre de choix avec recherche).
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LIMITS } from '@/constants/Config';
import { usePantryItems } from '@/hooks/usePantryItems';
import { usePalette } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { isUsableForRecipes, pruneMustUse } from '@/utils/RecipeAvailability';
import { pluralize } from '@/utils/Format';
import { AppButton } from '@/components/common/AppButton';
import { Chip } from '@/components/common/Chip';
import { InventoryPicker } from '@/components/recipes/InventoryPicker';

interface MustUsePickerProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

/**
 * Produits imposés.
 * @param props identifiants choisis et action
 * @returns élément
 */
export function MustUsePicker({ selectedIds, onChange }: MustUsePickerProps) {
  const palette = usePalette();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [removedNotice, setRemovedNotice] = useState<string | null>(null);
  // Chargé à l'affichage pour les noms et le nettoyage, rechargé à chaque ouverture du choix
  const loadedItems = usePantryItems(true);
  const pickerItems = usePantryItems(pickerVisible) ?? [];
  const names = useMemo(
    () => new Map([...(loadedItems ?? []), ...pickerItems].map((item) => [item.id, item.name])),
    [loadedItems, pickerItems],
  );
  const choices = useMemo(
    () => pickerItems.filter((item) => isUsableForRecipes(item) && !selectedIds.includes(item.id)),
    [pickerItems, selectedIds],
  );

  // Retire les produits imposés devenus indisponibles (supprimés, épuisés, périmés) et le signale
  useEffect(() => {
    if (!loadedItems) return;
    const { kept, removed } = pruneMustUse(selectedIds, loadedItems);
    if (removed === 0) return;
    onChange(kept);
    setRemovedNotice(`${pluralize(removed, 'produit imposé retiré', 'produits imposés retirés')} : épuisé, périmé ou supprimé.`);
    // Volontairement une seule fois par chargement de l'inventaire
  }, [loadedItems]);

  /**
   * Ajoute le produit choisi.
   * @param item produit
   */
  const add = (item: PantryItem) => {
    setPickerVisible(false);
    setRemovedNotice(null);
    if (!selectedIds.includes(item.id)) onChange([...selectedIds, item.id].slice(0, LIMITS.mustUseMax));
  };

  return (
    <View style={styles.container}>
      {removedNotice ? <Text style={[styles.notice, { color: palette.warning }]}>{removedNotice}</Text> : null}
      {selectedIds.length > 0 ? (
        <View style={styles.chips}>
          {selectedIds.map((id) => (
            <Chip
              key={id}
              label={names.get(id) ?? 'Produit'}
              icon="close"
              selected
              onPress={() => onChange(selectedIds.filter((other) => other !== id))}
            />
          ))}
        </View>
      ) : null}
      {selectedIds.length < LIMITS.mustUseMax ? (
        <AppButton label="Imposer un produit" icon="add" variant="ghost" onPress={() => setPickerVisible(true)} />
      ) : null}
      <InventoryPicker visible={pickerVisible} items={choices} onSelect={add} onClose={() => setPickerVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  notice: { fontSize: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
