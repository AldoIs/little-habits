import { toLocalDate, type LocalDate } from '@/domain/shared/date';
import {
  computeEntryCompletion,
  validateMetricValuesInput,
} from '@/domain/tracking/completionEngine';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import type { DataRepository } from '../ports/repositories';

export interface RecordHabitCommand {
  habitId: string;
  date: LocalDate;
  time?: string;
  booleanValue?: boolean;
  metricValues?: Array<{ metricId: string; value: number }>;
  explicitAction?: 'skip' | 'rest';
  note?: string;
  isHistoricalCorrection?: boolean;
}

export class TrackingService {
  constructor(private readonly repo: DataRepository) {}

  async recordEntry(cmd: RecordHabitCommand): Promise<{
    entry: HabitEntry;
    metricValues: MetricValue[];
  }> {
    const habit = await this.repo.getHabit(cmd.habitId);
    if (!habit) {
      throw new Error('Hábito no encontrado.');
    }

    const metrics = await this.repo.listMetricsByHabit(cmd.habitId);
    if (cmd.metricValues && cmd.metricValues.length > 0) {
      const validationErrors = validateMetricValuesInput(metrics, cmd.metricValues);
      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join(' '));
      }
    }

    const { status, progressPercent } = computeEntryCompletion({
      habit,
      metrics,
      booleanValue: cmd.booleanValue,
      metricValues: cmd.metricValues,
      explicitAction: cmd.explicitAction,
    });

    const existing = await this.repo.getEntry(cmd.habitId, cmd.date);
    const now = new Date().toISOString();
    const today = toLocalDate();
    const entryId = existing?.id ?? crypto.randomUUID();

    const entry: HabitEntry = {
      id: entryId,
      habitId: cmd.habitId,
      date: cmd.date,
      time: cmd.time ?? existing?.time,
      booleanValue:
        habit.trackingType === 'boolean' ? Boolean(cmd.booleanValue) : undefined,
      status,
      progressPercent,
      note: cmd.note !== undefined ? cmd.note.trim() || undefined : existing?.note,
      isHistoricalCorrection:
        cmd.isHistoricalCorrection ?? (cmd.date < today && Boolean(existing)),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const metricValues: MetricValue[] = (cmd.metricValues ?? []).map((mv) => ({
      id: crypto.randomUUID(),
      entryId,
      habitId: cmd.habitId,
      metricId: mv.metricId,
      date: cmd.date,
      value: mv.value,
    }));

    await this.repo.saveEntry(entry, metricValues);
    return { entry, metricValues };
  }
}
