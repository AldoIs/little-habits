import Dexie, { type Table } from 'dexie';
import { DEFAULT_CATEGORIES, type Category, type Habit, type MetricDefinition } from '@/domain/habits/types';
import type { Pet, PetEvent } from '@/domain/pets/types';
import type { Reminder } from '@/domain/reminders/types';
import type { Schedule } from '@/domain/schedules/types';
import { DEFAULT_APP_SETTINGS, type AppSettings } from '@/domain/settings/types';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';

export const CURRENT_DB_SCHEMA_VERSION = 2;

export class LittleHabitsDatabase extends Dexie {
  habits!: Table<Habit, string>;
  schedules!: Table<Schedule, string>;
  categories!: Table<Category, string>;
  metricDefinitions!: Table<MetricDefinition, string>;
  entries!: Table<HabitEntry, string>;
  metricValues!: Table<MetricValue, string>;
  pets!: Table<Pet, string>;
  petEvents!: Table<PetEvent, string>;
  reminders!: Table<Reminder, string>;
  settings!: Table<AppSettings, string>;

  constructor(dbName = 'little-habits-db') {
    super(dbName);

    // Schema v1: initial tables
    this.version(1).stores({
      habits: 'id, categoryId, status, trackingType, startDate',
      schedules: 'id, habitId, type',
      categories: 'id, name, isDefault',
      metricDefinitions: 'id, habitId, order',
      entries: 'id, habitId, date, [habitId+date], status',
      metricValues: 'id, entryId, habitId, metricId, date, [habitId+date]',
      pets: 'id, speciesId',
      petEvents: 'id, petId, createdAt',
      reminders: 'id, habitId, enabled',
      settings: 'id',
    });

    // Schema v2: adds compound index [metricId+date] for faster analytics queries
    // and ensures non-destructive migration preserving all personal records.
    this.version(2)
      .stores({
        habits: 'id, categoryId, status, trackingType, startDate',
        schedules: 'id, habitId, type',
        categories: 'id, name, isDefault',
        metricDefinitions: 'id, habitId, order',
        entries: 'id, habitId, date, [habitId+date], status',
        metricValues: 'id, entryId, habitId, metricId, date, [habitId+date], [metricId+date]',
        pets: 'id, speciesId',
        petEvents: 'id, petId, createdAt',
        reminders: 'id, habitId, enabled',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        // Non-destructive upgrade: ensure settings has installedVersion & updatedAt
        const existingSettings = await tx.table('settings').get('app-settings');
        if (existingSettings) {
          await tx.table('settings').put({
            ...DEFAULT_APP_SETTINGS,
            ...existingSettings,
            updatedAt: new Date().toISOString(),
          });
        }
      });
  }
}

export async function initializeDatabase(
  db: LittleHabitsDatabase,
  appVersion: string
): Promise<void> {
  await db.open();

  const existingCategories = await db.categories.count();
  if (existingCategories === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  }

  const existingSettings = await db.settings.get('app-settings');
  if (!existingSettings) {
    await db.settings.put({
      ...DEFAULT_APP_SETTINGS,
      installedVersion: appVersion,
      updatedAt: new Date().toISOString(),
    });
  } else if (existingSettings.installedVersion !== appVersion) {
    await db.settings.put({
      ...existingSettings,
      installedVersion: appVersion,
      updatedAt: new Date().toISOString(),
    });
  }
}

/**
 * Creates a lightweight local pre-migration snapshot in sessionStorage/localStorage
 * before running any schema or software update, without ever sending data externally.
 */
export async function createLocalPreMigrationSnapshot(
  db: LittleHabitsDatabase
): Promise<{ timestamp: string; recordCount: number }> {
  const [habits, entries, pets] = await Promise.all([
    db.habits.toArray(),
    db.entries.toArray(),
    db.pets.toArray(),
  ]);
  const snapshot = {
    timestamp: new Date().toISOString(),
    schemaVersion: CURRENT_DB_SCHEMA_VERSION,
    counts: {
      habits: habits.length,
      entries: entries.length,
      pets: pets.length,
    },
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('little-habits-pre-update-meta', JSON.stringify(snapshot));
    }
  } catch {
    // Ignore storage quota errors for metadata marker
  }
  return {
    timestamp: snapshot.timestamp,
    recordCount: habits.length + entries.length + pets.length,
  };
}

/**
 * Erases all local user data from IndexedDB and re-initializes default
 * categories and clean settings so the app returns to onboarding.
 */
export async function resetAllLocalData(
  database: LittleHabitsDatabase,
  appVersion: string
): Promise<void> {
  await database.transaction(
    'rw',
    [
      database.habits,
      database.schedules,
      database.categories,
      database.metricDefinitions,
      database.entries,
      database.metricValues,
      database.pets,
      database.petEvents,
      database.reminders,
      database.settings,
    ],
    async () => {
      await Promise.all([
        database.habits.clear(),
        database.schedules.clear(),
        database.categories.clear(),
        database.metricDefinitions.clear(),
        database.entries.clear(),
        database.metricValues.clear(),
        database.pets.clear(),
        database.petEvents.clear(),
        database.reminders.clear(),
        database.settings.clear(),
      ]);

      await database.categories.bulkPut(DEFAULT_CATEGORIES);
      await database.settings.put({
        ...DEFAULT_APP_SETTINGS,
        installedVersion: appVersion,
        updatedAt: new Date().toISOString(),
      });
    }
  );

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('little-habits-pre-update-meta');
    }
  } catch {
    // Ignore storage errors
  }
}

export const db = new LittleHabitsDatabase();
