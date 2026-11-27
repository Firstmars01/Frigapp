/**
 * Fichier : ChipGroup.tsx
 * Rôle : groupe de pastilles à choix unique (en ligne défilante ou sur plusieurs lignes).
 */
import { ScrollView, StyleSheet, View } from 'react-native';
import type { IconName } from '@/constants/Categories';
import { Chip } from '@/components/common/Chip';

export interface ChipOption<T extends string | number> {
  value: T;
  label: string;
  icon?: IconName;
}

interface ChipGroupProps<T extends string | number> {
  options: readonly ChipOption<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
  scrollable?: boolean;
}

/**
 * Transforme une liste de valeurs en options (libellé = valeur).
 * @param values valeurs
 * @returns options
 */
export function toChipOptions<T extends string>(values: readonly T[]): ChipOption<T>[] {
  return values.map((value) => ({ value, label: value }));
}

/**
 * Groupe de pastilles.
 * @param props options, valeur sélectionnée, action, mode défilant
 * @returns élément groupe
 */
export function ChipGroup<T extends string | number>({ options, selected, onSelect, scrollable = false }: ChipGroupProps<T>) {
  const chips = options.map((option) => (
    <Chip
      key={String(option.value)}
      label={option.label}
      icon={option.icon}
      selected={option.value === selected}
      onPress={() => onSelect(option.value)}
    />
  ));
  if (scrollable) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {chips}
      </ScrollView>
    );
  }
  return <View style={styles.wrap}>{chips}</View>;
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 2, paddingVertical: 2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
