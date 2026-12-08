/**
 * Fichier : index.ts
 * Rôle : point d'entrée de l'app : démarre Expo Router et enregistre le gestionnaire du widget
 * d'écran d'accueil (appelé par Android même quand l'app est fermée).
 */
import 'expo-router/entry';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from '@/widget/WidgetTaskHandler';

registerWidgetTaskHandler(widgetTaskHandler);
