/**
 * Fichier : NotificationService.ts
 * Rôle : rappels de péremption 100 % locaux. Une notification est programmée à 9h00,
 * 2 jours avant la date de péremption (regroupée par jour). La programmation est
 * recalculée à chaque modification de l'inventaire et au démarrage.
 */
import * as Notifications from 'expo-notifications';
import { NOTIFICATION_CONFIG, SETTING_KEYS } from '@/constants/Config';
import * as PantryRepository from '@/database/PantryRepository';
import * as SettingsRepository from '@/database/SettingsRepository';
import { addDays, parseIsoDate, toIsoDate } from '@/utils/DateUtils';

/**
 * Configure l'affichage des notifications et le canal Android (à appeler au démarrage).
 */
export async function configureNotifications(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  await Notifications.setNotificationChannelAsync(NOTIFICATION_CONFIG.channelId, {
    name: 'Alertes de péremption',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/**
 * Demande l'autorisation d'afficher des notifications (Android 13+).
 * @returns vrai si autorisé
 */
async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Indique si les rappels sont activés.
 * @returns vrai si activés
 */
export async function isEnabled(): Promise<boolean> {
  return (await SettingsRepository.getSetting(SETTING_KEYS.notificationsEnabled)) === '1';
}

/**
 * Active ou désactive les rappels.
 * @param enabled état souhaité
 * @returns état réellement appliqué (faux si permission refusée)
 */
export async function setEnabled(enabled: boolean): Promise<boolean> {
  if (enabled && !(await ensurePermission())) return false;
  await SettingsRepository.setSetting(SETTING_KEYS.notificationsEnabled, enabled ? '1' : '0');
  if (enabled) {
    await rescheduleExpiryAlerts();
  } else {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
  return enabled;
}

/**
 * Construit le texte d'une notification.
 * @param names produits concernés
 * @returns corps du message
 */
function buildBody(names: string[]): string {
  const shown = names.slice(0, NOTIFICATION_CONFIG.maxNamesInBody).join(', ');
  const rest = names.length - NOTIFICATION_CONFIG.maxNamesInBody;
  return rest > 0 ? `${shown} et ${rest} autre(s) expirent dans 2 jours.` : `${shown} : expire dans 2 jours.`;
}

/**
 * Recalcule toutes les notifications programmées à partir de l'inventaire.
 */
export async function rescheduleExpiryAlerts(): Promise<void> {
  if (!(await isEnabled())) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  const groups = new Map<string, { date: Date; names: string[] }>();
  for (const item of await PantryRepository.findAll()) {
    const expiry = parseIsoDate(item.expiryDate);
    if (!expiry || item.isPermanent || item.quantity <= 0) continue;
    const trigger = addDays(expiry, -NOTIFICATION_CONFIG.daysBefore);
    trigger.setHours(NOTIFICATION_CONFIG.hour, 0, 0, 0);
    if (trigger.getTime() <= now) continue;
    const key = toIsoDate(trigger);
    const group = groups.get(key) ?? { date: trigger, names: [] };
    group.names.push(item.name);
    groups.set(key, group);
  }

  const ordered = [...groups.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const group of ordered.slice(0, NOTIFICATION_CONFIG.maxScheduled)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Produits bientôt périmés', body: buildBody(group.names) },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: group.date,
        channelId: NOTIFICATION_CONFIG.channelId,
      },
    });
  }
}

/**
 * Recalcule les rappels sans jamais bloquer l'action en cours en cas d'échec.
 */
export async function refreshSilently(): Promise<void> {
  try {
    await rescheduleExpiryAlerts();
  } catch (error) {
    if (__DEV__) console.warn(error);
  }
}
