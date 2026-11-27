/**
 * Fichier : ShoppingFormModal.tsx
 * Rôle : formulaire d'ajout manuel à la liste de courses.
 */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORIES, CATEGORY_ICONS, UNITS } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { useThemedStyles } from '@/hooks/useTheme';
import type { ShoppingDraft } from '@/types/Shopping';
import { toUserMessage } from '@/utils/Errors';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, toChipOptions } from '@/components/common/ChipGroup';
import { FormField } from '@/components/common/FormField';
import { ModalSheet } from '@/components/common/ModalSheet';
import { StatusMessage } from '@/components/common/StatusMessage';

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c, icon: CATEGORY_ICONS[c] }));
const UNIT_OPTIONS = toChipOptions(UNITS);
const EMPTY_DRAFT: ShoppingDraft = { name: '', quantityText: '1', unit: 'unité', category: 'Placard' };

interface ShoppingFormModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (draft: ShoppingDraft) => Promise<void>;
}

/**
 * Formulaire d'ajout aux courses.
 * @param props visibilité et actions
 * @returns élément
 */
export function ShoppingFormModal({ visible, onClose, onSubmit }: ShoppingFormModalProps) {
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState<ShoppingDraft>(EMPTY_DRAFT);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setDraft(EMPTY_DRAFT);
      setError(null);
    }
  }, [visible]);

  /** Valide et transmet le brouillon. */
  const submit = async () => {
    setSaving(true);
    try {
      await onSubmit(draft);
    } catch (caught) {
      setError(toUserMessage(caught, "Impossible d'ajouter ce produit."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title="Ajouter aux courses"
      onClose={onClose}
      footer={<AppButton label="Ajouter" icon="add" variant="primary" loading={saving} onPress={() => void submit()} />}
    >
      <FormField
        label="Produit"
        value={draft.name}
        maxLength={LIMITS.nameMax}
        placeholder="Ex : Lait demi-écrémé"
        onChangeText={(name) => setDraft((d) => ({ ...d, name }))}
      />
      <FormField
        label="Quantité"
        value={draft.quantityText}
        keyboardType="decimal-pad"
        maxLength={10}
        onChangeText={(quantityText) => setDraft((d) => ({ ...d, quantityText }))}
      />
      <View style={styles.group}>
        <Text style={styles.label}>Unité</Text>
        <ChipGroup options={UNIT_OPTIONS} selected={draft.unit} onSelect={(unit) => setDraft((d) => ({ ...d, unit }))} />
      </View>
      <View style={styles.group}>
        <Text style={styles.label}>Zone de rangement</Text>
        <ChipGroup options={CATEGORY_OPTIONS} selected={draft.category} onSelect={(category) => setDraft((d) => ({ ...d, category }))} />
      </View>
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
  });
}
