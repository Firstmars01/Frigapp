/**
 * Fichier : DetectedItemsList.tsx
 * Rôle : liste de validation des produits détectés par l'IA (cases à cocher, nom,
 * quantité, unité et zone modifiables) avant ajout groupé à l'inventaire.
 */
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { CATEGORIES, CATEGORY_ICONS, UNITS, type Category, type Unit } from '@/constants/Categories';
import type { Palette } from '@/constants/Colors';
import { LIMITS } from '@/constants/Config';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { AppButton } from '@/components/common/AppButton';
import { ChipGroup, toChipOptions } from '@/components/common/ChipGroup';
import { IconButton } from '@/components/common/IconButton';

/** Ligne modifiable de la liste de validation. */
export interface DetectedRow {
  key: string;
  selected: boolean;
  name: string;
  category: Category;
  quantityText: string;
  unit: Unit;
}

const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c, icon: CATEGORY_ICONS[c] }));
const UNIT_OPTIONS = toChipOptions(UNITS);

interface DetectedItemsListProps {
  rows: DetectedRow[];
  saving: boolean;
  onChange: (rows: DetectedRow[]) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Liste de validation.
 * @param props lignes, état d'enregistrement, actions
 * @returns élément
 */
export function DetectedItemsList({ rows, saving, onChange, onConfirm, onCancel }: DetectedItemsListProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const selectedCount = rows.filter((row) => row.selected).length;

  /**
   * Modifie une ligne.
   * @param key clé de la ligne
   * @param patch champs modifiés
   */
  const updateRow = (key: string, patch: Partial<DetectedRow>) => {
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{rows.length} produit(s) détecté(s) : vérifie avant d'ajouter</Text>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: row }) => (
          <View style={[styles.card, !row.selected && styles.unselected]}>
            <View style={styles.headerRow}>
              <IconButton
                icon={row.selected ? 'checkbox' : 'square-outline'}
                label={row.selected ? 'Exclure ce produit' : 'Inclure ce produit'}
                color={palette.primary}
                onPress={() => updateRow(row.key, { selected: !row.selected })}
              />
              <TextInput
                style={[styles.input, styles.nameInput]}
                value={row.name}
                maxLength={LIMITS.nameMax}
                onChangeText={(name) => updateRow(row.key, { name })}
                accessibilityLabel="Nom du produit"
              />
              <TextInput
                style={[styles.input, styles.qtyInput]}
                value={row.quantityText}
                keyboardType="decimal-pad"
                maxLength={10}
                onChangeText={(quantityText) => updateRow(row.key, { quantityText })}
                accessibilityLabel="Quantité"
              />
            </View>
            <ChipGroup options={UNIT_OPTIONS} selected={row.unit} onSelect={(unit) => updateRow(row.key, { unit })} scrollable />
            <ChipGroup options={CATEGORY_OPTIONS} selected={row.category} onSelect={(category) => updateRow(row.key, { category })} scrollable />
          </View>
        )}
      />
      <View style={styles.footer}>
        <AppButton label="Annuler" variant="ghost" onPress={onCancel} />
        <AppButton
          label={`Ajouter ${selectedCount} produit(s)`}
          icon="checkmark"
          variant="primary"
          disabled={selectedCount === 0}
          loading={saving}
          onPress={onConfirm}
        />
      </View>
    </View>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    container: { flex: 1, gap: 8 },
    title: { fontSize: 15, fontWeight: '600', color: palette.text },
    list: { gap: 10, paddingBottom: 12 },
    card: { gap: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface },
    unselected: { opacity: 0.5 },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    input: {
      borderWidth: 1,
      borderColor: palette.border,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 6,
      color: palette.text,
      backgroundColor: palette.background,
    },
    nameInput: { flex: 1 },
    qtyInput: { width: 64, textAlign: 'center' },
    footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  });
}
