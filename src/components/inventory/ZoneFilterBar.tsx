/**
 * Fichier : ZoneFilterBar.tsx
 * Rôle : barre de filtres de l'inventaire (Tous, Urgents J-3, zones).
 */
import { CATEGORIES, CATEGORY_ICONS } from '@/constants/Categories';
import type { InventoryFilter } from '@/utils/InventoryFilters';
import { ChipGroup, type ChipOption } from '@/components/common/ChipGroup';

const FILTER_OPTIONS: ChipOption<InventoryFilter>[] = [
  { value: 'Tous', label: 'Tous', icon: 'apps-outline' },
  { value: 'Urgents', label: 'Urgents (J-3)', icon: 'alarm-outline' },
  ...CATEGORIES.map((category) => ({ value: category, label: category, icon: CATEGORY_ICONS[category] })),
];

interface ZoneFilterBarProps {
  selected: InventoryFilter;
  onSelect: (filter: InventoryFilter) => void;
}

/**
 * Barre de filtres défilante.
 * @param props filtre courant et action
 * @returns élément
 */
export function ZoneFilterBar({ selected, onSelect }: ZoneFilterBarProps) {
  return <ChipGroup options={FILTER_OPTIONS} selected={selected} onSelect={onSelect} scrollable />;
}
