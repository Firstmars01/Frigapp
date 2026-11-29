/**
 * Fichier : InventoryPicker.tsx
 * Rôle : fenêtre de choix d'un produit de l'inventaire, avec recherche sans accents.
 */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import { matchesSearch } from '@/utils/TextSearch';
import { AppButton } from '@/components/common/AppButton';
import { ModalSheet } from '@/components/common/ModalSheet';
import { SearchBar } from '@/components/common/SearchBar';
import { describeItem } from '@/components/recipes/LinkedItemButton';

// Limite d'affichage pour garder la fenêtre fluide (la recherche affine)
const MAX_VISIBLE = 80;

interface InventoryPickerProps {
  visible: boolean;
  items: PantryItem[];
  onSelect: (item: PantryItem) => void;
  onClose: () => void;
  onUnlink?: () => void;
}

/**
 * Sélecteur de produit.
 * @param props visibilité, produits, actions de choix / fermeture / détachement
 * @returns élément
 */
export function InventoryPicker({ visible, items, onSelect, onClose, onUnlink }: InventoryPickerProps) {
  const styles = useThemedStyles(createStyles);
  const [query, setQuery] = useState('');

  // Repart d'une recherche vide à chaque ouverture
  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const matches = useMemo(() => items.filter((item) => matchesSearch(item.name, query)).slice(0, MAX_VISIBLE), [items, query]);

  return (
    <ModalSheet
      visible={visible}
      title="Choisir un produit"
      onClose={onClose}
      footer={onUnlink ? <AppButton label="Aucun produit relié" icon="unlink-outline" variant="ghost" onPress={onUnlink} /> : undefined}
    >
      <SearchBar value={query} onChangeText={setQuery} />
      {matches.length === 0 ? <Text style={styles.empty}>Aucun produit trouvé.</Text> : null}
      {matches.map((item) => (
        <Pressable key={item.id} style={styles.row} accessibilityRole="button" onPress={() => onSelect(item)}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.meta}>{describeItem(item)}</Text>
        </Pressable>
      ))}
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
    row: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: palette.border, gap: 2 },
    name: { fontSize: 15, color: palette.text, fontWeight: '600' },
    meta: { fontSize: 12, color: palette.textMuted },
    empty: { fontSize: 14, color: palette.textMuted },
  });
}
