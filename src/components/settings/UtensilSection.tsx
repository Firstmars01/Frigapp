/**
 * Fichier : UtensilSection.tsx
 * Rôle : Réglages > Ustensiles : coche les ustensiles que tu possèdes. L'IA n'utilise que
 * ceux-là ; si aucun n'est coché, elle n'a aucune contrainte.
 */
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { UTENSILS, UTENSIL_LABELS, type Utensil } from '@/constants/RecipeOptions';
import { useThemedStyles } from '@/hooks/useTheme';
import * as RecipePreferencesService from '@/services/RecipePreferencesService';
import { Chip } from '@/components/common/Chip';
import { Section } from '@/components/common/Section';

/**
 * Section ustensiles.
 * @returns élément
 */
export function UtensilSection() {
  const styles = useThemedStyles(createStyles);
  const [selected, setSelected] = useState<Utensil[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    RecipePreferencesService.getUtensils()
      .then(setSelected)
      .catch(() => setSelected([]))
      .finally(() => setLoaded(true));
  }, []);

  /**
   * Coche ou décoche un ustensile et enregistre aussitôt.
   * @param utensil ustensile
   */
  const toggle = (utensil: Utensil) => {
    if (!loaded) return;
    const next = selected.includes(utensil) ? selected.filter((other) => other !== utensil) : [...selected, utensil];
    setSelected(next);
    RecipePreferencesService.setUtensils(next).catch(() => Alert.alert('Erreur', 'Impossible d\'enregistrer les ustensiles.'));
  };

  return (
    <Section icon="restaurant-outline" title="Ustensiles de cuisine">
      <Text style={styles.hint}>
        {selected.length === 0
          ? 'Aucun ustensile coché : les recettes peuvent utiliser n\'importe lequel.'
          : 'Les recettes n\'utiliseront que les ustensiles cochés.'}
      </Text>
      <View style={styles.chips}>
        {UTENSILS.map((utensil) => (
          <Chip
            key={utensil}
            label={UTENSIL_LABELS[utensil]}
            icon={selected.includes(utensil) ? 'checkmark' : undefined}
            selected={selected.includes(utensil)}
            onPress={() => toggle(utensil)}
          />
        ))}
      </View>
    </Section>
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
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  });
}
