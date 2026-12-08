/**
 * Fichier : ModalSheet.tsx
 * Rôle : fenêtre modale glissant du bas, avec titre, contenu défilant et pied de page.
 * La fenêtre remonte au-dessus du clavier pour que le champ saisi reste visible.
 * Sur tablette : fenêtre centrée, ou panneau intégré dans une colonne (presentation "panel").
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';
import { useLayoutMode } from '@/hooks/useLayoutMode';
import { IconButton } from '@/components/common/IconButton';

interface ModalSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  // "panel" : affichée dans une colonne de l'écran (tablette en deux colonnes), sans fenêtre
  presentation?: 'modal' | 'panel';
}

/**
 * Modale en bas d'écran.
 * @param props visibilité, titre, fermeture, contenu, pied
 * @returns élément modal
 */
export function ModalSheet({ visible, title, onClose, children, footer, presentation = 'modal' }: ModalSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { isTablet } = useLayoutMode();

  const body = (
    <>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <IconButton icon="close" label="Fermer" onPress={onClose} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  );

  // Panneau intégré : la colonne de droite d'un écran en deux colonnes
  if (presentation === 'panel') {
    return visible ? (
      <KeyboardAvoidingView behavior="padding" style={styles.panel}>
        {body}
      </KeyboardAvoidingView>
    ) : null;
  }

  return (
    <Modal visible={visible} animationType={isTablet ? 'fade' : 'slide'} transparent onRequestClose={onClose}>
      {/* Ajoute en bas un espace de la hauteur du clavier : la fenêtre remonte d'autant */}
      <KeyboardAvoidingView behavior="padding" style={[styles.backdrop, isTablet && styles.backdropCentered]}>
        {/* Sur tablette : fenêtre centrée de 600 dp au plus, au lieu d'une feuille pleine largeur */}
        <View style={[styles.sheet, isTablet && styles.sheetCentered]}>{body}</View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * Crée les styles.
 * @param palette palette courante
 * @returns styles
 */
function createStyles(palette: Palette) {
  return StyleSheet.create({
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: palette.overlay },
    backdropCentered: { justifyContent: 'center', alignItems: 'center', padding: 24 },
    sheetCentered: { width: '100%', maxWidth: 600, maxHeight: '90%', borderRadius: 20 },
    panel: { flex: 1, backgroundColor: palette.background, borderLeftWidth: 1, borderLeftColor: palette.border },
    sheet: {
      maxHeight: '92%',
      // Laisse la fenêtre rétrécir quand le clavier prend de la place
      flexShrink: 1,
      backgroundColor: palette.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 8,
    },
    title: { fontSize: 18, fontWeight: '700', color: palette.text, flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 16, gap: 16 },
    footer: { padding: 16, borderTopWidth: 1, borderTopColor: palette.border, gap: 8 },
  });
}
