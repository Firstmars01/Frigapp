/**
 * Fichier : SoundSlotRow.tsx
 * Rôle : une ligne des Réglages > Sons : moment concerné, état (son personnel ou silence),
 * et boutons Choisir / Écouter / Retirer.
 */
import { StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { SOUND_SLOT_LABELS, type SoundSlot } from '@/constants/Sounds';
import { usePalette, useThemedStyles } from '@/hooks/useTheme';
import { IconButton } from '@/components/common/IconButton';

interface SoundSlotRowProps {
  slot: SoundSlot;
  configured: boolean;
  busy: boolean;
  onPick: () => void;
  onPreview: () => void;
  onClear: () => void;
}

/**
 * Ligne d'un emplacement de son.
 * @param props emplacement, état et actions
 * @returns élément
 */
export function SoundSlotRow({ slot, configured, busy, onPick, onPreview, onClear }: SoundSlotRowProps) {
  const palette = usePalette();
  const styles = useThemedStyles(createStyles);
  const { label, description } = SOUND_SLOT_LABELS[slot];
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={[styles.status, { color: configured ? palette.primary : palette.textMuted }]}>
          {configured ? 'Son personnel' : 'Aucun son (silence)'}
        </Text>
      </View>
      <View style={styles.actions}>
        <IconButton icon="folder-open-outline" label={`Choisir un son : ${label}`} disabled={busy} onPress={onPick} />
        <IconButton icon="play-outline" label={`Écouter : ${label}`} disabled={busy || !configured} onPress={onPreview} />
        <IconButton icon="trash-outline" label={`Retirer le son : ${label}`} color={palette.danger} disabled={busy || !configured} onPress={onClear} />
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
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: palette.border },
    texts: { flex: 1, gap: 2 },
    label: { fontSize: 15, fontWeight: '600', color: palette.text },
    description: { fontSize: 12, color: palette.textMuted },
    status: { fontSize: 12, fontWeight: '600' },
    actions: { flexDirection: 'row' },
  });
}
