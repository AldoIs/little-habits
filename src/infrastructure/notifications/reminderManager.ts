import type { Reminder } from '@/domain/reminders/types';
import { toLocalDate } from '@/domain/shared/date';

export interface NotificationAdapter {
  isSupported(): boolean;
  getPermission(): NotificationPermission | 'unsupported';
  requestPermission(): Promise<NotificationPermission | 'unsupported'>;
  showNotification(title: string, body: string): Promise<void>;
}

/**
 * Browser Notification API adapter.
 * Note: PWA background notifications when the browser/app is closed are limited
 * by the OS/browser. For reliable closed-app local notifications, a Capacitor
 * LocalNotifications adapter can implement this same interface.
 */
export class WebNotificationAdapter implements NotificationAdapter {
  isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  getPermission(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  }

  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.isSupported()) return 'unsupported';
    return await Notification.requestPermission();
  }

  async showNotification(title: string, body: string): Promise<void> {
    if (!this.isSupported() || Notification.permission !== 'granted') return;
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
        });
        return;
      }
    }
    new Notification(title, { body, icon: './icons/icon-192.png' });
  }
}

export function isReminderDueNow(reminder: Reminder, now = new Date()): boolean {
  if (!reminder.enabled) return false;
  const today = toLocalDate(now);
  if (reminder.lastTriggeredDate === today) return false;

  const dow = now.getDay();
  if (reminder.days.length > 0 && !reminder.days.includes(dow)) return false;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}` === reminder.time;
}

export const PWA_REMINDER_LIMITATIONS =
  'En una PWA web, los recordatorios funcionan de forma confiable mientras la aplicación está abierta o en segundo plano activo. Si el sistema operativo cierra completamente el navegador, las notificaciones locales programadas pueden no dispararse sin una integración nativa (Capacitor Local Notifications).';
