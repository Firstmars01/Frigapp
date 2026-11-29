/**
 * Fichier : ModalSheet.tsx
 * Rôle : fenêtre modale glissant du bas, avec titre, contenu défilant et pied de page.
 * La fenêtre remonte au-dessus du clavier pour que le champ saisi reste visible.
 */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Palette } from '@/constants/Colors';
import { useThemedStyles } from '@/hooks/useTheme';
import { IconButton } from '@/components/common/IconButton';

interface ModalSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Modale en bas d'écran.
 * @param props visibilité, titre, fermeture, contenu, pied
 * @returns élément modal
 */
export function ModalSheet({ visible, title, onClose, children, footer }: ModalSheetProps) {
  const styles = useThemedStyles(createStyles);
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      {/* Ajoute en bas un espace de la hauteur du clavier : la fenêtre remonte d'autant */}
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <IconButton icon="close" label="Fermer" onPress={onClose} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.content}
          >
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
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
