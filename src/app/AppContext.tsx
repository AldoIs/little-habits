import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { HabitService } from '@/application/habits/habitService';
import { PetService } from '@/application/pets/petService';
import type { HabitWithDetails } from '@/application/ports/repositories';
import { TrackingService, type RecordHabitCommand } from '@/application/tracking/trackingService';
import { UpdateManager, type PreparedUpdate } from '@/application/updates/updateManager';
import type { Category } from '@/domain/habits/types';
import type { Pet, PetEvent } from '@/domain/pets/types';
import type { AppSettings } from '@/domain/settings/types';
import { addDays, toLocalDate } from '@/domain/shared/date';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import type { UpdateCheckResult } from '@/domain/updates/types';
import {
  CURRENT_DB_SCHEMA_VERSION,
  createLocalPreMigrationSnapshot,
  db,
  initializeDatabase,
} from '@/infrastructure/database/db';
import { DexieDataRepository } from '@/infrastructure/database/dexieRepository';
import {
  isReminderDueNow,
  type NotificationAdapter,
} from '@/infrastructure/notifications/reminderManager';
import { createNotificationAdapter } from '@/infrastructure/notifications/capacitorNotificationAdapter';
import { WorkboxSwCoordinator } from '@/infrastructure/pwa/swCoordinator';
import {
  DEFAULT_UPDATE_MANIFEST_URL,
  UPDATE_PUBLIC_KEY_HEX,
} from '@/infrastructure/updates/publicKey';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AppContextValue {
  ready: boolean;
  repo: DexieDataRepository;
  habitService: HabitService;
  trackingService: TrackingService;
  petService: PetService;
  updateManager: UpdateManager;
  notifications: NotificationAdapter;
  settings: AppSettings;
  categories: Category[];
  habits: HabitWithDetails[];
  todayEntries: HabitEntry[];
  activePet?: Pet;
  petEvents: PetEvent[];
  updateCheck: UpdateCheckResult | null;
  preparedUpdate: PreparedUpdate | null;
  swWaiting: boolean;
  canInstallPwa: boolean;
  isStandalone: boolean;
  promptInstallPwa: () => Promise<boolean>;
  refreshAll: () => Promise<void>;
  recordHabit: (cmd: RecordHabitCommand) => Promise<{ entry: HabitEntry; metricValues: MetricValue[] }>;
  checkUpdatesNow: (ignorePostponed?: boolean) => Promise<UpdateCheckResult>;
  prepareAndConfirmUpdate: () => Promise<void>;
  postponeAvailableUpdate: () => Promise<void>;
  seedDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const appVersion = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

  const services = useMemo(() => {
    const repo = new DexieDataRepository(db);
    const swCoordinator = new WorkboxSwCoordinator();
    const habitService = new HabitService(repo);
    const trackingService = new TrackingService(repo);
    const petService = new PetService(repo);
    const notifications = createNotificationAdapter();
    const updateManager = new UpdateManager(repo, {
      currentVersion: appVersion,
      currentDatabaseSchema: CURRENT_DB_SCHEMA_VERSION,
      manifestUrl: DEFAULT_UPDATE_MANIFEST_URL,
      publicKeyHex: UPDATE_PUBLIC_KEY_HEX,
      swCoordinator,
      onBeforeActivate: async () => {
        await createLocalPreMigrationSnapshot(db);
      },
    });
    return {
      repo,
      swCoordinator,
      habitService,
      trackingService,
      petService,
      notifications,
      updateManager,
    };
  }, [appVersion]);

  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    id: 'app-settings',
    installedVersion: appVersion,
    animationsEnabled: true,
    theme: 'pastel',
    language: 'es',
    onboardingCompleted: false,
    defaultSpecies: 'chinchilla',
    persistentStorageRequested: false,
    demoModeEnabled: false,
    updatedAt: new Date().toISOString(),
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [habits, setHabits] = useState<HabitWithDetails[]>([]);
  const [todayEntries, setTodayEntries] = useState<HabitEntry[]>([]);
  const [activePet, setActivePet] = useState<Pet | undefined>(undefined);
  const [petEvents, setPetEvents] = useState<PetEvent[]>([]);
  const [updateCheck, setUpdateCheck] = useState<UpdateCheckResult | null>(null);
  const [preparedUpdate, setPreparedUpdate] = useState<PreparedUpdate | null>(null);
  const [swWaiting, setSwWaiting] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const promptInstallPwa = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
      return true;
    }
    return false;
  }, [installPrompt]);

  const refreshAll = useCallback(async () => {
    const today = toLocalDate();
    const [loadedSettings, loadedCats, loadedHabits, loadedToday, pet] = await Promise.all([
      services.repo.getSettings(),
      services.habitService.listCategories(),
      services.habitService.listHabitsWithDetails(),
      services.repo.listEntriesByDate(today),
      services.petService.getActivePet(),
    ]);
    setSettings(loadedSettings);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', loadedSettings.theme ?? 'pastel');
    }
    setCategories(loadedCats);
    setHabits(loadedHabits);
    setTodayEntries(loadedToday);
    setActivePet(pet);
    if (pet) {
      const events = await services.repo.listPetEvents(pet.id, 15);
      setPetEvents(events);
    } else {
      setPetEvents([]);
    }
  }, [services]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await initializeDatabase(db, appVersion);
      if (!mounted) return;
      await refreshAll();
      setReady(true);

      // Register SW & listen for waiting updates (never auto-activates)
      services.swCoordinator.onUpdateReady(() => {
        if (mounted) setSwWaiting(true);
      });
      await services.swCoordinator.register().catch(() => {});

      // Non-blocking startup update check
      const check = await services.updateManager.checkForUpdates();
      if (mounted) setUpdateCheck(check);
    })();
    return () => {
      mounted = false;
    };
  }, [appVersion, refreshAll, services]);

  // In-app reminder scheduler while app is open
  useEffect(() => {
    if (!ready) return;
    const interval = window.setInterval(async () => {
      const reminders = await services.repo.listReminders();
      const now = new Date();
      const today = toLocalDate(now);
      for (const r of reminders) {
        if (isReminderDueNow(r, now)) {
          await services.notifications.showNotification('Little Habits', r.message);
          await services.repo.saveReminder({ ...r, lastTriggeredDate: today });
        }
      }
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [ready, services]);

  const recordHabit = useCallback(
    async (cmd: RecordHabitCommand) => {
      const result = await services.trackingService.recordEntry(cmd);
      if (activePet) {
        const trigger =
          result.entry.status === 'completed'
            ? 'completed'
            : result.entry.status === 'partial'
              ? 'partial'
              : result.entry.status === 'rest'
                ? 'rest'
                : undefined;
        await services.petService.syncPetWithProgress(activePet.id, trigger);
      }
      await refreshAll();
      return result;
    },
    [activePet, refreshAll, services]
  );

  const checkUpdatesNow = useCallback(
    async (ignorePostponed = true) => {
      const res = await services.updateManager.checkForUpdates({ ignorePostponed });
      setUpdateCheck(res);
      return res;
    },
    [services]
  );

  const prepareAndConfirmUpdate = useCallback(async () => {
    if (!updateCheck?.manifest) return;
    const prep = await services.updateManager.downloadAndPrepareUpdate(updateCheck.manifest);
    setPreparedUpdate(prep);
    await services.updateManager.activatePreparedUpdate(prep);
  }, [services, updateCheck]);

  const postponeAvailableUpdate = useCallback(async () => {
    if (!updateCheck?.manifest) return;
    await services.updateManager.postponeUpdate(updateCheck.manifest.version);
    setUpdateCheck({
      ...updateCheck,
      status: 'postponed',
    });
    await refreshAll();
  }, [refreshAll, services, updateCheck]);

  const seedDemoData = useCallback(async () => {
    const today = toLocalDate();
    const h1 = await services.habitService.createHabit({
      name: 'Leer un libro',
      description: 'Lectura diaria antes de dormir',
      categoryId: 'cat-reading',
      icon: 'book',
      color: '#BFD8F5',
      trackingType: 'numeric',
      startDate: addDays(today, -14),
      schedule: { type: 'daily', restDaysOfWeek: [0] },
      metrics: [
        {
          name: 'Páginas',
          unit: 'págs',
          dataType: 'integer',
          targetValue: 20,
          desiredDirection: 'increase',
          order: 0,
        },
      ],
    });
    const h2 = await services.habitService.createHabit({
      name: 'Tomar agua',
      categoryId: 'cat-health',
      icon: 'droplet',
      color: '#B9E4CF',
      trackingType: 'boolean',
      startDate: addDays(today, -14),
      schedule: { type: 'daily' },
    });
    const h3 = await services.habitService.createHabit({
      name: 'Cuidado personal',
      categoryId: 'cat-wellness',
      icon: 'sparkles',
      color: '#F6C8D7',
      trackingType: 'multi-metric',
      startDate: addDays(today, -14),
      schedule: { type: 'weekly_target', weeklyTarget: 3 },
      metrics: [
        {
          name: 'Meditación',
          unit: 'min',
          dataType: 'integer',
          targetValue: 15,
          desiredDirection: 'increase',
          order: 0,
        },
        {
          name: 'Estiramiento',
          unit: 'min',
          dataType: 'integer',
          targetValue: 10,
          desiredDirection: 'increase',
          order: 1,
        },
      ],
    });

    for (let i = 10; i >= 1; i--) {
      const d = addDays(today, -i);
      const pages = i % 3 === 0 ? 12 : 22 + (i % 5);
      await services.trackingService.recordEntry({
        habitId: h1.habit.id,
        date: d,
        metricValues: [{ metricId: h1.metrics[0].id, value: pages }],
        note: i === 2 ? 'Capítulo muy interesante sobre hábitos.' : undefined,
      });
      if (i % 4 !== 0) {
        await services.trackingService.recordEntry({
          habitId: h2.habit.id,
          date: d,
          booleanValue: true,
        });
      }
      if (i % 2 === 0) {
        await services.trackingService.recordEntry({
          habitId: h3.habit.id,
          date: d,
          metricValues: [
            { metricId: h3.metrics[0].id, value: 15 },
            { metricId: h3.metrics[1].id, value: 10 },
          ],
        });
      }
    }
    if (activePet) {
      await services.petService.syncPetWithProgress(activePet.id, 'completed');
    }
    await refreshAll();
  }, [activePet, refreshAll, services]);

  const value: AppContextValue = {
    ready,
    repo: services.repo,
    habitService: services.habitService,
    trackingService: services.trackingService,
    petService: services.petService,
    updateManager: services.updateManager,
    notifications: services.notifications,
    settings,
    categories,
    habits,
    todayEntries,
    activePet,
    petEvents,
    updateCheck,
    preparedUpdate,
    swWaiting,
    canInstallPwa: Boolean(installPrompt),
    isStandalone,
    promptInstallPwa,
    refreshAll,
    recordHabit,
    checkUpdatesNow,
    prepareAndConfirmUpdate,
    postponeAvailableUpdate,
    seedDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
