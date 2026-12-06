import type { Category, Habit, MetricDefinition } from '@/domain/habits/types';
import type { Pet, PetEvent } from '@/domain/pets/types';
import type { Reminder } from '@/domain/reminders/types';
import type { Schedule } from '@/domain/schedules/types';
import type { AppSettings } from '@/domain/settings/types';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import { CURRENT_DB_SCHEMA_VERSION, type LittleHabitsDatabase } from '@/infrastructure/database/db';

export const BACKUP_FORMAT_ID = 'little-habits-backup';
export const BACKUP_FORMAT_VERSION = 1;

export interface LittleHabitsBackupPayload {
  format: typeof BACKUP_FORMAT_ID;
  formatVersion: number;
  databaseSchema: number;
  exportedAt: string;
  data: {
    categories: Category[];
    habits: Habit[];
    schedules: Schedule[];
    metricDefinitions: MetricDefinition[];
    entries: HabitEntry[];
    metricValues: MetricValue[];
    pets: Pet[];
    petEvents: PetEvent[];
    reminders: Reminder[];
    settings?: Partial<AppSettings>;
  };
}

export interface BackupImportPreview {
  valid: boolean;
  errors: string[];
  payload?: LittleHabitsBackupPayload;
  summary?: {
    exportedAt: string;
    habitsCount: number;
    entriesCount: number;
    petsCount: number;
    notesCount: number;
  };
}

export async function exportDatabaseToJson(
  db: LittleHabitsDatabase
): Promise<LittleHabitsBackupPayload> {
  const [
    categories,
    habits,
    schedules,
    metricDefinitions,
    entries,
    metricValues,
    pets,
    petEvents,
    reminders,
    settings,
  ] = await Promise.all([
    db.categories.toArray(),
    db.habits.toArray(),
    db.schedules.toArray(),
    db.metricDefinitions.toArray(),
    db.entries.toArray(),
    db.metricValues.toArray(),
    db.pets.toArray(),
    db.petEvents.toArray(),
    db.reminders.toArray(),
    db.settings.get('app-settings'),
  ]);

  return {
    format: BACKUP_FORMAT_ID,
    formatVersion: BACKUP_FORMAT_VERSION,
    databaseSchema: CURRENT_DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      categories,
      habits,
      schedules,
      metricDefinitions,
      entries,
      metricValues,
      pets,
      petEvents,
      reminders,
      settings: settings
        ? {
            animationsEnabled: settings.animationsEnabled,
            defaultSpecies: settings.defaultSpecies,
            selectedPetId: settings.selectedPetId,
            onboardingCompleted: settings.onboardingCompleted,
          }
        : undefined,
    },
  };
}

export function validateAndPreviewBackup(rawJson: string): BackupImportPreview {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { valid: false, errors: ['El archivo no contiene un JSON válido.'] };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, errors: ['Estructura de respaldo inválida.'] };
  }

  const p = parsed as Partial<LittleHabitsBackupPayload>;
  if (p.format !== BACKUP_FORMAT_ID) {
    errors.push('El archivo no corresponde a un respaldo de Little Habits.');
  }
  if (typeof p.formatVersion !== 'number' || p.formatVersion > BACKUP_FORMAT_VERSION) {
    errors.push(`Versión de respaldo no soportada (${p.formatVersion}).`);
  }
  if (!p.data || typeof p.data !== 'object') {
    errors.push('Falta la sección "data" del respaldo.');
  }

  if (errors.length > 0 || !p.data) {
    return { valid: false, errors };
  }

  const d = p.data;
  const requiredArrays = [
    'categories',
    'habits',
    'schedules',
    'metricDefinitions',
    'entries',
    'metricValues',
    'pets',
    'petEvents',
    'reminders',
  ] as const;

  for (const key of requiredArrays) {
    if (!Array.isArray(d[key])) {
      errors.push(`Falta o es inválida la colección "${key}".`);
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  // Validate relational integrity: entries & schedules must reference known habits
  const habitIds = new Set(d.habits.map((h) => h.id));
  const orphanEntries = d.entries.filter((e) => !habitIds.has(e.habitId));
  if (orphanEntries.length > 0) {
    errors.push(
      `Se detectaron ${orphanEntries.length} registros sin hábito asociado.`
    );
  }

  // Deduplicate by id check
  const seenHabitIds = new Set<string>();
  for (const h of d.habits) {
    if (seenHabitIds.has(h.id)) {
      errors.push(`ID de hábito duplicado: ${h.id}`);
      break;
    }
    seenHabitIds.add(h.id);
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const payload = p as LittleHabitsBackupPayload;
  return {
    valid: true,
    errors: [],
    payload,
    summary: {
      exportedAt: payload.exportedAt,
      habitsCount: payload.data.habits.length,
      entriesCount: payload.data.entries.length,
      petsCount: payload.data.pets.length,
      notesCount: payload.data.entries.filter((e) => Boolean(e.note)).length,
    },
  };
}

export async function applyBackupRestore(
  db: LittleHabitsDatabase,
  payload: LittleHabitsBackupPayload,
  mode: 'replace' | 'merge' = 'replace'
): Promise<void> {
  const d = payload.data;
  await db.transaction(
    'rw',
    [
      db.categories,
      db.habits,
      db.schedules,
      db.metricDefinitions,
      db.entries,
      db.metricValues,
      db.pets,
      db.petEvents,
      db.reminders,
      db.settings,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.categories.clear(),
          db.habits.clear(),
          db.schedules.clear(),
          db.metricDefinitions.clear(),
          db.entries.clear(),
          db.metricValues.clear(),
          db.pets.clear(),
          db.petEvents.clear(),
          db.reminders.clear(),
        ]);
      }

      if (d.categories.length) await db.categories.bulkPut(d.categories);
      if (d.habits.length) await db.habits.bulkPut(d.habits);
      if (d.schedules.length) await db.schedules.bulkPut(d.schedules);
      if (d.metricDefinitions.length)
        await db.metricDefinitions.bulkPut(d.metricDefinitions);
      if (d.entries.length) await db.entries.bulkPut(d.entries);
      if (d.metricValues.length) await db.metricValues.bulkPut(d.metricValues);
      if (d.pets.length) await db.pets.bulkPut(d.pets);
      if (d.petEvents.length) await db.petEvents.bulkPut(d.petEvents);
      if (d.reminders.length) await db.reminders.bulkPut(d.reminders);

      if (d.settings) {
        const current = await db.settings.get('app-settings');
        if (current) {
          await db.settings.put({
            ...current,
            ...d.settings,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  );
}
