/**
 * Fichier : ItemFormModal.tsx
 * Rôle : formulaire complet d'ajout/modification d'un article (zone, quantité, unité,
 * date de péremption manuelle, article permanent).
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, CATEGORY_ICONS, UNITS } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { useThemedStyles } from '@/hooks/useTheme';
import type { PantryItemDraft } from '@/types/Pantry';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, toChipOptions } from '@/components/common/ChipGroup';
import { DateField } from '@/components/common/DateField';
import { FormField } from '@/components/common/FormField';
import { ModalSheet } from '@/components/common/ModalSheet';
import { StatusMessage } from '@/components/common/StatusMessage';
import { SwitchRow } from '@/components/common/SwitchRow';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c, icon: CATEGORY_ICONS[c] }));
const UNIT_OPTIONS = toChipOptions(UNITS);

interface ItemFormModalProps {
  visible: boolean;
  title: string;
  initial: PantryItemDraft;
  notice?: string | null;
  onClose: () => void;
  onSubmit: (draft: PantryItemDraft) => Promise<void>;
  // "panel" sur tablette en deux colonnes : formulaire affiché à droite de la liste
  presentation?: 'modal' | 'panel';
}

/**
 * Formulaire d'article dans une modale.
 * @param props visibilité, titre, valeurs initiales, message d'info, actions
 * @returns élément
 */
export function ItemFormModal({ visible, title, initial, notice, onClose, onSubmit, presentation = 'modal' }: ItemFormModalProps) {
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState<PantryItemDraft>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Réinitialise le formulaire à chaque ouverture
  useEffect(() => {
    if (visible) {
      setDraft(initial);
      setError(null);
    }
  }, [visible, initial]);

  /**
   * Met à jour un champ du brouillon.
   * @param key champ
   * @param value nouvelle valeur
   */
  const update = <K extends keyof PantryItemDraft>(key: K, value: PantryItemDraft[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  /** Valide et transmet le brouillon. */
  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit(draft);
    } catch (caught) {
      setError(toUserMessage(caught, "Impossible d'enregistrer l'article."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title={title}
      onClose={onClose}
      presentation={presentation}
      footer={<AppButton label="Enregistrer" icon="checkmark" variant="primary" loading={saving} onPress={() => void submit()} />}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <FormField
        label="Nom du produit"
        value={draft.name}
        onChangeText={(text) => update('name', text)}
        maxLength={LIMITS.nameMax}
        placeholder="Ex : Crème fraîche"
      />
      <View style={styles.group}>
        <Text style={styles.label}>Zone</Text>
        <ChipGroup options={CATEGORY_OPTIONS} selected={draft.category} onSelect={(value) => update('category', value)} />
      </View>
      <SwitchRow
        label="Article permanent / Épice"
        description="Toujours considéré en stock (sel, huile, épices...)."
        value={draft.isPermanent}
        onValueChange={(value) => update('isPermanent', value)}
      />
      {draft.isPermanent ? null : (
        <>
          <FormField
            label="Quantité"
            value={draft.quantityText}
            onChangeText={(text) => update('quantityText', text)}
            keyboardType="decimal-pad"
            maxLength={10}
            placeholder="Ex : 250 (vide = 1)"
            // En modification, toucher le champ sélectionne la valeur pour la remplacer
            selectTextOnFocus
          />
          <View style={styles.group}>
            <Text style={styles.label}>Unité</Text>
            <ChipGroup options={UNIT_OPTIONS} selected={draft.unit} onSelect={(value) => update('unit', value)} />
          </View>
          <DateField label="Date de péremption" value={draft.expiryDate} onChange={(value) => update('expiryDate', value)} />
        </>
      )}
      {draft.barcode ? <Text style={styles.meta}>Code-barres : {draft.barcode}</Text> : null}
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
    group: { gap: 8 },
    label: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
    notice: { fontSize: 14, color: palette.text, backgroundColor: palette.surfaceAlt, padding: 12, borderRadius: 10 },
    meta: { fontSize: 12, color: palette.textMuted },
  });
}
