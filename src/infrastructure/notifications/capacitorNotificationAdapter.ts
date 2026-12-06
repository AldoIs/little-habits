import type { Reminder } from '@/domain/reminders/types';
import { WebNotificationAdapter, type NotificationAdapter } from './reminderManager';

interface CapacitorLocalNotificationsPlugin {
  checkPermissions?: () => Promise<{ display: string }>;
  requestPermissions?: () => Promise<{ display: string }>;
  schedule?: (options: {
    notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule?: { at?: Date; repeats?: boolean };
    }>;
  }) => Promise<void>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  Plugins?: {
    LocalNotifications?: CapacitorLocalNotificationsPlugin;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isCapacitorNative(): boolean {
  const cap = getCapacitor();
  return Boolean(cap?.isNativePlatform?.() && cap?.Plugins?.LocalNotifications);
}

/**
 * Capacitor LocalNotifications adapter for reliable background/closed-app reminders
 * when Little Habits is packaged as a native Android/iOS app via Capacitor.
 */
export class CapacitorNotificationAdapter implements NotificationAdapter {
  private get plugin(): CapacitorLocalNotificationsPlugin | undefined {
    return getCapacitor()?.Plugins?.LocalNotifications;
  }

  isSupported(): boolean {
    return Boolean(this.plugin);
  }

  getPermission(): NotificationPermission | 'unsupported' {
    return this.isSupported() ? 'default' : 'unsupported';
  }

  async requestPermission(): Promise<NotificationPermission | 'unsupported'> {
    if (!this.plugin?.requestPermissions) return 'unsupported';
    const res = await this.plugin.requestPermissions();
    return res.display === 'granted' ? 'granted' : 'denied';
  }

  async showNotification(title: string, body: string): Promise<void> {
    if (!this.plugin?.schedule) return;
    await this.plugin.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2_000_000_000),
          title,
          body,
          schedule: { at: new Date(Date.now() + 250) },
        },
      ],
    });
  }

  async scheduleHabitReminder(reminder: Reminder): Promise<void> {
    if (!this.plugin?.schedule || !reminder.enabled) return;
    const [hh, mm] = reminder.time.split(':').map(Number);
    const next = new Date();
    next.setHours(hh, mm, 0, 0);
    if (next.getTime() <= Date.now()) {
      next.setDate(next.getDate() + 1);
    }
    const numericId = Math.abs(
      reminder.id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 0)
    );
    await this.plugin.schedule({
      notifications: [
        {
          id: numericId,
          title: 'Little Habits',
          body: reminder.message,
          schedule: { at: next, repeats: true },
        },
      ],
    });
  }
}

export function createNotificationAdapter(): NotificationAdapter {
  if (isCapacitorNative()) {
    return new CapacitorNotificationAdapter();
  }
  return new WebNotificationAdapter();
}
