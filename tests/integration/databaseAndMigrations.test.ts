import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { HabitService } from '@/application/habits/habitService';
import { TrackingService } from '@/application/tracking/trackingService';
import { LittleHabitsDatabase, initializeDatabase, resetAllLocalData } from '@/infrastructure/database/db';
import { DexieDataRepository } from '@/infrastructure/database/dexieRepository';

describe('IndexedDB Persistence & Migrations', () => {
  it('persists habits, multi-metric entries, notes, and historical corrections', async () => {
    const dbName = `test-persist-${crypto.randomUUID()}`;
    const db1 = new LittleHabitsDatabase(dbName);
    await initializeDatabase(db1, '1.0.0');
    const repo1 = new DexieDataRepository(db1);
    const habitSvc = new HabitService(repo1);
    const trackSvc = new TrackingService(repo1);

    const created = await habitSvc.createHabit({
      name: 'Lectura nocturna',
      categoryId: 'cat-reading',
      icon: 'book',
      color: '#BFD8F5',
      trackingType: 'numeric',
      startDate: '2026-12-01',
      schedule: { type: 'daily' },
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

    await trackSvc.recordEntry({
      habitId: created.habit.id,
      date: '2026-12-02',
      metricValues: [{ metricId: created.metrics[0].id, value: 12 }],
      note: 'Primera nota',
    });

    // Historical correction
    await trackSvc.recordEntry({
      habitId: created.habit.id,
      date: '2026-12-02',
      metricValues: [{ metricId: created.metrics[0].id, value: 25 }],
      note: 'Corregido a 25 páginas',
      isHistoricalCorrection: true,
    });

    db1.close();

    // Reopen DB to verify persistence
    const db2 = new LittleHabitsDatabase(dbName);
    await db2.open();
    const repo2 = new DexieDataRepository(db2);
    const entry = await repo2.getEntry(created.habit.id, '2026-12-02');
    expect(entry?.status).toBe('completed');
    expect(entry?.note).toBe('Corregido a 25 páginas');
    expect(entry?.isHistoricalCorrection).toBe(true);

    await db2.delete();
  });

  it('migrates schema v1 to v2 without losing any personal habit or entry data', async () => {
    const dbName = `test-migrate-${crypto.randomUUID()}`;

    // Create v1 database manually and insert records
    const v1 = new Dexie(dbName);
    v1.version(1).stores({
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
    await v1.open();
    await v1.table('habits').put({
      id: 'h-v1',
      name: 'Hábito v1',
      categoryId: 'cat-health',
      icon: 'star',
      color: '#B9E4CF',
      trackingType: 'boolean',
      startDate: '2026-11-01',
      status: 'active',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    });
    await v1.table('entries').put({
      id: 'e-v1',
      habitId: 'h-v1',
      date: '2026-11-02',
      booleanValue: true,
      status: 'completed',
      progressPercent: 100,
      note: 'Dato valioso v1',
      createdAt: '2026-11-02T00:00:00Z',
      updatedAt: '2026-11-02T00:00:00Z',
    });
    v1.close();

    // Open with v2 LittleHabitsDatabase
    const v2 = new LittleHabitsDatabase(dbName);
    await initializeDatabase(v2, '1.1.0');
    const habit = await v2.habits.get('h-v1');
    const entry = await v2.entries.get('e-v1');

    expect(habit?.name).toBe('Hábito v1');
    expect(entry?.note).toBe('Dato valioso v1');
    expect(entry?.status).toBe('completed');

    await v2.delete();
  });

  it('resets all local data while preserving default categories and clean settings', async () => {
    const dbName = `test-reset-${crypto.randomUUID()}`;
    const testDb = new LittleHabitsDatabase(dbName);
    await initializeDatabase(testDb, '1.0.0');
    const repo = new DexieDataRepository(testDb);
    const habitSvc = new HabitService(repo);
    const trackSvc = new TrackingService(repo);

    const created = await habitSvc.createHabit({
      name: 'Correr',
      categoryId: 'cat-exercise',
      icon: 'star',
      color: '#F9D99A',
      trackingType: 'boolean',
      startDate: '2026-12-01',
      schedule: { type: 'daily' },
    });
    await trackSvc.recordEntry({
      habitId: created.habit.id,
      date: '2026-12-06',
      booleanValue: true,
    });

    await resetAllLocalData(testDb, '1.0.0');

    expect(await testDb.habits.count()).toBe(0);
    expect(await testDb.entries.count()).toBe(0);
    expect(await testDb.categories.count()).toBeGreaterThan(0);
    const settings = await repo.getSettings();
    expect(settings.onboardingCompleted).toBe(false);

    await testDb.delete();
  });
});
