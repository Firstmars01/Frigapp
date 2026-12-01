/**
 * Fichier : RecipeFormModal.tsx
 * Rôle : formulaire de création / modification d'une recette manuelle
 * (titre, temps, ingrédients reliés ou non à l'inventaire, étapes).
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { usePantryItems } from '@/hooks/usePantryItems';
import { useThemedStyles } from '@/hooks/useTheme';
import type { PantryItem } from '@/types/Pantry';
import type { IngredientDraft, RecipeDraft } from '@/types/Recipe';
import { toUserMessage } from '@/utils/Errors';
import { emptyIngredientDraft } from '@/utils/RecipeDraft';
import { AppButton } from '@/components/common/AppButton';
import { FormField } from '@/components/common/FormField';
import { ModalSheet } from '@/components/common/ModalSheet';
import { StatusMessage } from '@/components/common/StatusMessage';
import { IngredientEditorRow } from '@/components/recipes/IngredientEditorRow';
import { InventoryPicker } from '@/components/recipes/InventoryPicker';
import { StepEditorRow } from '@/components/recipes/StepEditorRow';

// Cible du sélecteur : un ingrédient existant (sa position) ou l'ajout depuis l'inventaire
type PickerTarget = { kind: 'ingredient'; index: number } | { kind: 'new' } | null;

interface RecipeFormModalProps {
  visible: boolean;
  title: string;
  initial: RecipeDraft;
  onClose: () => void;
  onSubmit: (draft: RecipeDraft) => Promise<void>;
}

/**
 * Remplace un élément d'une liste à une position donnée.
 * @param list liste
 * @param index position
 * @param value nouvel élément
 * @returns nouvelle liste
 */
function replaceAt<T>(list: T[], index: number, value: T): T[] {
  return list.map((current, position) => (position === index ? value : current));
}

/**
 * Formulaire de recette.
 * @param props visibilité, titre, valeurs initiales, actions
 * @returns élément
 */
export function RecipeFormModal({ visible, title, initial, onClose, onSubmit }: RecipeFormModalProps) {
  const styles = useThemedStyles(createStyles);
  const loadedItems = usePantryItems(visible);
  const items = useMemo(() => loadedItems ?? [], [loadedItems]);
  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const [draft, setDraft] = useState<RecipeDraft>(initial);
  const [picker, setPicker] = useState<PickerTarget>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Réinitialise le formulaire à chaque ouverture
  useEffect(() => {
    if (visible) {
      setDraft(initial);
      setError(null);
      setPicker(null);
    }
  }, [visible, initial]);

  /**
   * Modifie un ingrédient.
   * @param index position
   * @param patch champs modifiés
   */
  const updateIngredient = (index: number, patch: Partial<IngredientDraft>) => {
    setDraft((previous) => {
      const current = previous.ingredients[index];
      if (!current) return previous;
      return { ...previous, ingredients: replaceAt(previous.ingredients, index, { ...current, ...patch }) };
    });
  };

  /**
   * Applique le produit choisi (relie l'ingrédient, ou en ajoute un nouveau pré-rempli).
   * @param item produit choisi, ou null pour détacher
   */
  const applyPick = (item: PantryItem | null) => {
    if (picker?.kind === 'ingredient') {
      const current = draft.ingredients[picker.index];
      // Un ingrédient sans nom prend celui du produit choisi
      const name = current && !current.name.trim() && item ? item.name : current?.name;
      updateIngredient(picker.index, { itemId: item?.id ?? null, ...(name !== undefined ? { name } : {}) });
    }
    if (picker?.kind === 'new' && item) {
      setDraft((previous) => ({
        ...previous,
        ingredients: [...previous.ingredients, { name: item.name, quantityText: '', unit: item.unit, itemId: item.id }],
      }));
    }
    setPicker(null);
  };

  /** Valide et transmet le formulaire (les erreurs de validation s'affichent ici). */
  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSubmit(draft);
    } catch (caught) {
      setError(toUserMessage(caught, "Impossible d'enregistrer la recette."));
    } finally {
      setSaving(false);
    }
  };

  const canAddIngredient = draft.ingredients.length < LIMITS.recipeMaxIngredients;
  const canAddStep = draft.steps.length < LIMITS.recipeMaxSteps;

  return (
    <ModalSheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={<AppButton label="Enregistrer" icon="checkmark" variant="primary" loading={saving} onPress={() => void submit()} />}
    >
      <FormField
        label="Titre"
        value={draft.title}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, title: text }))}
        maxLength={LIMITS.recipeTitleMax}
        placeholder="Ex : Gratin de courgettes"
      />
      <FormField
        label="Pour combien de personnes (1 à 12)"
        value={draft.servingsText}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, servingsText: text }))}
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        placeholder="2"
      />
      <FormField
        label="Temps actif (minutes)"
        value={draft.prepTimeText}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, prepTimeText: text }))}
        keyboardType="number-pad"
        maxLength={3}
        placeholder="Ex : 30"
      />
      <FormField
        label="Marinade (minutes, facultatif)"
        value={draft.marinadeText}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, marinadeText: text }))}
        keyboardType="number-pad"
        maxLength={4}
        placeholder="Ex : 720 pour 12 h"
      />
      <FormField
        label="Cuisson (minutes, facultatif)"
        value={draft.cookingText}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, cookingText: text }))}
        keyboardType="number-pad"
        maxLength={4}
        placeholder="Ex : 240 pour 4 h"
      />
      <FormField
        label="Temps total, marinade et repos compris (minutes)"
        value={draft.totalTimeText}
        onChangeText={(text) => setDraft((previous) => ({ ...previous, totalTimeText: text }))}
        keyboardType="number-pad"
        maxLength={4}
        placeholder="Ex : 1470 pour 24 h 30"
      />

      <Text style={styles.heading}>Ingrédients</Text>
      {draft.ingredients.map((ingredient, index) => (
        <IngredientEditorRow
          key={`ingredient-${index}`}
          ingredient={ingredient}
          linkedItem={ingredient.itemId === null ? null : (itemsById.get(ingredient.itemId) ?? null)}
          onChange={(patch) => updateIngredient(index, patch)}
          onPickItem={() => setPicker({ kind: 'ingredient', index })}
          onRemove={() => setDraft((previous) => ({ ...previous, ingredients: previous.ingredients.filter((_, position) => position !== index) }))}
        />
      ))}
      {canAddIngredient ? (
        <View style={styles.actions}>
          <View style={styles.cell}>
            <AppButton
              label="Ingrédient libre"
              icon="add"
              onPress={() => setDraft((previous) => ({ ...previous, ingredients: [...previous.ingredients, emptyIngredientDraft()] }))}
            />
          </View>
          <View style={styles.cell}>
            <AppButton label="Depuis l'inventaire" icon="file-tray-outline" onPress={() => setPicker({ kind: 'new' })} />
          </View>
        </View>
      ) : null}

      <Text style={styles.heading}>Étapes</Text>
      {draft.steps.map((step, index) => (
        <StepEditorRow
          key={`step-${index}`}
          index={index}
          text={step}
          onChange={(text) => setDraft((previous) => ({ ...previous, steps: replaceAt(previous.steps, index, text) }))}
          onRemove={() => setDraft((previous) => ({ ...previous, steps: previous.steps.filter((_, position) => position !== index) }))}
        />
      ))}
      {canAddStep ? (
        <AppButton label="Ajouter une étape" icon="add" onPress={() => setDraft((previous) => ({ ...previous, steps: [...previous.steps, ''] }))} />
      ) : null}

      <StatusMessage status={error ? { type: 'error', message: error } : null} />
      <InventoryPicker
        visible={picker !== null}
        items={items}
        onSelect={applyPick}
        onClose={() => setPicker(null)}
        onUnlink={picker?.kind === 'ingredient' ? () => applyPick(null) : undefined}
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
    heading: { fontSize: 15, fontWeight: '700', color: palette.text, marginTop: 4 },
    actions: { flexDirection: 'row', gap: 8 },
    cell: { flex: 1 },
  });
}
