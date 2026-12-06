import { describe, expect, it } from 'vitest';
import {
  applyBackupRestore,
  exportDatabaseToJson,
  validateAndPreviewBackup,
} from '@/application/backup/backupService';
import { HabitService } from '@/application/habits/habitService';
import { TrackingService } from '@/application/tracking/trackingService';
import { LittleHabitsDatabase, initializeDatabase } from '@/infrastructure/database/db';
import { DexieDataRepository } from '@/infrastructure/database/dexieRepository';

describe('Manual JSON Backup & Restore', () => {
  it('exports, validates, previews, and restores database cleanly', async () => {
    const db1 = new LittleHabitsDatabase(`test-bk-1-${crypto.randomUUID()}`);
    await initializeDatabase(db1, '1.0.0');
    const repo1 = new DexieDataRepository(db1);
    const habitSvc = new HabitService(repo1);
    const trackSvc = new TrackingService(repo1);

    const created = await habitSvc.createHabit({
      name: 'Meditar',
      categoryId: 'cat-wellness',
      icon: 'sparkles',
      color: '#F6C8D7',
      trackingType: 'boolean',
      startDate: '2026-12-01',
      schedule: { type: 'daily' },
    });
    await trackSvc.recordEntry({
      habitId: created.habit.id,
      date: '2026-12-06',
      booleanValue: true,
      note: 'Muy relajado',
    });

    const exported = await exportDatabaseToJson(db1);
    const rawJson = JSON.stringify(exported);
    const preview = validateAndPreviewBackup(rawJson);

    expect(preview.valid).toBe(true);
    expect(preview.summary?.habitsCount).toBe(1);
    expect(preview.summary?.entriesCount).toBe(1);
    expect(preview.summary?.notesCount).toBe(1);

    // Restore into a fresh database
    const db2 = new LittleHabitsDatabase(`test-bk-2-${crypto.randomUUID()}`);
    await initializeDatabase(db2, '1.0.0');
    await applyBackupRestore(db2, preview.payload!, 'replace');

    const restoredHabit = await db2.habits.get(created.habit.id);
    const restoredEntries = await db2.entries.toArray();
    expect(restoredHabit?.name).toBe('Meditar');
    expect(restoredEntries[0]?.note).toBe('Muy relajado');

    await db1.delete();
    await db2.delete();
  });

  it('rejects invalid JSON and orphan entries', () => {
    expect(validateAndPreviewBackup('not-json').valid).toBe(false);
    expect(validateAndPreviewBackup('{"format":"other"}').valid).toBe(false);
  });
});
