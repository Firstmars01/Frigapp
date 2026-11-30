/**
 * Fichier : CookAdjustModal.tsx
 * Rôle : fenêtre "Cuisiné (ajuster)" : corriger les doses, retirer ou ajouter des ingrédients
 * et changer le produit relié avant de déduire le stock. La recette n'est pas modifiée.
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { usePantryItems } from '@/hooks/usePantryItems';
import { useThemedStyles } from '@/hooks/useTheme';
import * as CookingService from '@/services/CookingService';
import type { PantryItem } from '@/types/Pantry';
import type { RecipeIngredient } from '@/types/Recipe';
import { buildCookLines, nextLineKey, type CookLine } from '@/utils/CookPlan';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { ModalSheet } from '@/components/common/ModalSheet';
import { StatusMessage } from '@/components/common/StatusMessage';
import { CookLineRow } from '@/components/recipes/CookLineRow';
import { InventoryPicker } from '@/components/recipes/InventoryPicker';

// Cible du sélecteur : une ligne existante (sa clé) ou l'ajout d'une nouvelle ligne
type PickerTarget = { kind: 'line'; key: string } | { kind: 'new' } | null;

interface CookAdjustModalProps {
  visible: boolean;
  title: string;
  ingredients: RecipeIngredient[];
  onClose: () => void;
  onCooked: (result: CookingService.CookResult) => void;
}

/**
 * Fenêtre d'ajustement avant déduction.
 * @param props visibilité, titre et ingrédients de la recette, actions
 * @returns élément
 */
export function CookAdjustModal({ visible, title, ingredients, onClose, onCooked }: CookAdjustModalProps) {
  const styles = useThemedStyles(createStyles);
  const loadedItems = usePantryItems(visible);
  const items = useMemo(() => loadedItems ?? [], [loadedItems]);
  const [lines, setLines] = useState<CookLine[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);

  // Réinitialise à chaque ouverture ; les lignes sont reliées dès que l'inventaire est chargé
  useEffect(() => {
    if (visible) {
      setInitialized(false);
      setLines([]);
      setError(null);
      setPicker(null);
    }
  }, [visible]);
  useEffect(() => {
    if (visible && !initialized && loadedItems !== null) {
      setLines(buildCookLines(ingredients, loadedItems));
      setInitialized(true);
    }
  }, [visible, initialized, loadedItems, ingredients]);

  /**
   * Modifie une ligne.
   * @param key clé de la ligne
   * @param patch champs modifiés
   */
  const updateLine = (key: string, patch: Partial<CookLine>) => {
    setLines((previous) => previous.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  };

  /**
   * Applique le produit choisi dans le sélecteur.
   * @param item produit choisi, ou null pour détacher
   */
  const applyPick = (item: PantryItem | null) => {
    if (picker?.kind === 'line') updateLine(picker.key, { itemId: item?.id ?? null });
    if (picker?.kind === 'new' && item) {
      setLines((previous) => [...previous, { key: nextLineKey(), name: item.name, quantityText: '', unit: item.unit, itemId: item.id }]);
    }
    setPicker(null);
  };

  /** Déduit le stock avec les lignes ajustées. */
  const submit = async () => {
    if (!initialized || saving) return;
    if (lines.length === 0) {
      setError('Aucun ingrédient à déduire.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      onCooked(await CookingService.cookLines(lines, title));
    } catch (caught) {
      setError(toUserMessage(caught, 'Mise à jour du stock impossible.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Ajuster avant de déduire"
      onClose={onClose}
      footer={<AppButton label="Déduire du stock" icon="checkmark" variant="primary" loading={saving} disabled={!initialized} onPress={() => void submit()} />}
    >
      <Text style={styles.hint}>Les modifications ne changent pas la recette. Une quantité vide n'est pas déduite.</Text>
      {loadedItems === null ? <Text style={styles.hint}>Chargement de l'inventaire...</Text> : null}
      {lines.map((line) => (
        <CookLineRow
          key={line.key}
          line={line}
          item={line.itemId === null ? null : (itemsById.get(line.itemId) ?? null)}
          onChange={(patch) => updateLine(line.key, patch)}
          onPickItem={() => setPicker({ kind: 'line', key: line.key })}
          onRemove={() => setLines((previous) => previous.filter((other) => other.key !== line.key))}
        />
      ))}
      <AppButton label="Ajouter un ingrédient" icon="add" onPress={() => setPicker({ kind: 'new' })} />
      <StatusMessage status={error ? { type: 'error', message: error } : null} />
      <InventoryPicker
        visible={picker !== null}
        items={items}
        onSelect={applyPick}
        onClose={() => setPicker(null)}
        onUnlink={picker?.kind === 'line' ? () => applyPick(null) : undefined}
      />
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
