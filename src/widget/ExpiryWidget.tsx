/**
 * Fichier : ExpiryWidget.tsx
 * Rôle : apparence du widget d'écran d'accueil "Péremptions" : nombre de produits à utiliser vite
 * et les 3 plus urgents. Un appui ouvre l'application.
 */
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetSummary } from '@/utils/WidgetSummary';

// Couleurs fixes (le widget est dessiné par Android, hors du thème de l'app)
const COLORS = {
  background: '#FFFFFF',
  primary: '#2E7D32',
  text: '#1B1F1B',
  muted: '#5F6B5C',
  danger: '#C62828',
  warning: '#E68A00',
} as const;

interface ExpiryWidgetProps {
  summary: WidgetSummary | null;
}

/**
 * Couleur de l'échéance (rouge jusqu'à demain, orange ensuite).
 * @param label libellé de l'échéance
 * @returns couleur
 */
function labelColor(label: string): `#${string}` {
  return label.startsWith('J-') ? COLORS.warning : COLORS.danger;
}

/**
 * Titre de synthèse.
 * @param summary contenu, ou null si les données n'ont pas pu être lues
 * @returns texte
 */
function headline(summary: WidgetSummary | null): string {
  if (!summary) return "Ouvre l'app pour mettre à jour";
  if (summary.count === 0) return 'Rien ne périme bientôt';
  return summary.count === 1 ? '1 produit à utiliser vite' : `${summary.count} produits à utiliser vite`;
}

/**
 * Widget "Péremptions".
 * @param props contenu à afficher
 * @returns arbre du widget
 */
export function ExpiryWidget({ summary }: ExpiryWidgetProps) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel="Frigapp, produits qui périment bientôt"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        backgroundColor: COLORS.background,
        borderRadius: 16,
        padding: 12,
        flexGap: 4,
      }}
    >
      <TextWidget text="Frigapp" style={{ fontSize: 13, fontWeight: 'bold', color: COLORS.primary }} />
      <TextWidget text={headline(summary)} style={{ fontSize: 15, fontWeight: 'bold', color: COLORS.text }} maxLines={1} truncate="END" />
      {(summary?.lines ?? []).map((line) => (
        <FlexWidget key={line.name} style={{ flexDirection: 'row', width: 'match_parent', justifyContent: 'space-between' }}>
          <TextWidget text={line.name} style={{ fontSize: 13, color: COLORS.muted }} maxLines={1} truncate="END" />
          <TextWidget text={line.label} style={{ fontSize: 13, fontWeight: 'bold', color: labelColor(line.label) }} />
        </FlexWidget>
      ))}
    </FlexWidget>
  );
}
