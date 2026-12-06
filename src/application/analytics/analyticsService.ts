import type { Habit, MetricDefinition } from '@/domain/habits/types';
import {
  countScheduledOpportunities,
  evaluateScheduleForDate,
} from '@/domain/schedules/scheduleEngine';
import type { Schedule } from '@/domain/schedules/types';
import {
  enumerateDates,
  getMonthStart,
  getWeekStart,
  type LocalDate,
} from '@/domain/shared/date';
import { resolveDayStatus } from '@/domain/tracking/completionEngine';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';

export type AnalyticsGranularity = 'daily' | 'weekly' | 'monthly';

export interface ComplianceSummary {
  scheduledOpportunities: number;
  completedCount: number;
  partialCount: number;
  missedCount: number;
  skippedCount: number;
  restCount: number;
  completionRate: number; // 0..100 based strictly on scheduledOpportunities
  currentStreak: number;
  bestStreak: number;
  trendDelta: number; // difference vs previous equivalent period
}

export interface MeasurementPoint {
  periodKey: string; // YYYY-MM-DD or week/month start
  label: string;
  value: number;
  average: number;
  target?: number;
  count: number;
}

export interface MetricSeries {
  metric: MetricDefinition;
  points: MeasurementPoint[];
  overallAverage: number;
  latestValue?: number;
  minValue?: number;
  maxValue?: number;
}

/**
 * Computes compliance statistics for a single habit in [from, to].
 * Rest days are excluded from the denominator and never count as missed.
 */
export function calculateHabitCompliance(params: {
  habit: Habit;
  schedule: Schedule;
  entries: HabitEntry[];
  from: LocalDate;
  to: LocalDate;
  today: LocalDate;
  previousEntries?: HabitEntry[];
  previousFrom?: LocalDate;
  previousTo?: LocalDate;
}): ComplianceSummary {
  const {
    habit,
    schedule,
    entries,
    from,
    to,
    today,
    previousEntries,
    previousFrom,
    previousTo,
  } = params;

  const entryByDate = new Map<LocalDate, HabitEntry>();
  for (const e of entries) {
    entryByDate.set(e.date, e);
  }

  const dates = enumerateDates(from, to);
  let completedCount = 0;
  let partialCount = 0;
  let missedCount = 0;
  let skippedCount = 0;
  let restCount = 0;

  let runningStreak = 0;
  let bestStreak = 0;

  for (const d of dates) {
    const entry = entryByDate.get(d);
    const status = resolveDayStatus({ habit, schedule, date: d, today, entry });
    const sched = evaluateScheduleForDate(habit, schedule, d);

    switch (status) {
      case 'completed':
        completedCount++;
        runningStreak++;
        if (runningStreak > bestStreak) bestStreak = runningStreak;
        break;
      case 'partial':
        partialCount++;
        // Partial keeps activity alive without inflating completedCount
        break;
      case 'missed':
        missedCount++;
        runningStreak = 0;
        break;
      case 'skipped':
        skippedCount++;
        runningStreak = 0;
        break;
      case 'rest':
        restCount++;
        // Rest days do NOT break streaks
        break;
      case 'unrecorded':
        // Today or unscheduled day does not break streak
        if (sched.isScheduled && d < today && schedule.type !== 'weekly_target' && schedule.type !== 'monthly_target') {
          runningStreak = 0;
        }
        break;
    }
  }

  // Current streak is the active trailing streak up to `to` (or `today`)
  let currentStreak = 0;
  for (let i = dates.length - 1; i >= 0; i--) {
    const d = dates[i];
    if (d > today) continue;
    const entry = entryByDate.get(d);
    const status = resolveDayStatus({ habit, schedule, date: d, today, entry });
    if (status === 'completed') {
      currentStreak++;
    } else if (status === 'rest') {
      continue;
    } else if (d === today && status === 'unrecorded') {
      // Today hasn't ended yet
      continue;
    } else {
      break;
    }
  }

  const scheduledOpportunities = countScheduledOpportunities(habit, schedule, from, to);
  const completionRate =
    scheduledOpportunities > 0
      ? Math.min(100, Math.round((completedCount / scheduledOpportunities) * 100))
      : 0;

  let trendDelta = 0;
  if (previousEntries && previousFrom && previousTo) {
    const prevSummary = calculateHabitCompliance({
      habit,
      schedule,
      entries: previousEntries,
      from: previousFrom,
      to: previousTo,
      today,
    });
    trendDelta = completionRate - prevSummary.completionRate;
  }

  return {
    scheduledOpportunities,
    completedCount,
    partialCount,
    missedCount,
    skippedCount,
    restCount,
    completionRate,
    currentStreak,
    bestStreak,
    trendDelta,
  };
}

/**
 * Builds independent measurement evolution series for a single MetricDefinition.
 * Never mixes incompatible units.
 */
export function buildMetricEvolutionSeries(params: {
  metric: MetricDefinition;
  values: MetricValue[];
  from: LocalDate;
  to: LocalDate;
  granularity: AnalyticsGranularity;
}): MetricSeries {
  const { metric, values, from, to, granularity } = params;
  const filtered = values
    .filter((v) => v.metricId === metric.id && v.date >= from && v.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (filtered.length === 0) {
    return {
      metric,
      points: [],
      overallAverage: 0,
    };
  }

  const buckets = new Map<string, number[]>();
  for (const v of filtered) {
    const key =
      granularity === 'daily'
        ? v.date
        : granularity === 'weekly'
          ? getWeekStart(v.date)
          : getMonthStart(v.date);
    const arr = buckets.get(key) ?? [];
    arr.push(v.value);
    buckets.set(key, arr);
  }

  const allNums = filtered.map((v) => v.value);
  const overallAverage = Number(
    (allNums.reduce((a, b) => a + b, 0) / allNums.length).toFixed(2)
  );

  const points: MeasurementPoint[] = Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, nums]) => {
      const sum = nums.reduce((a, b) => a + b, 0);
      const avg = Number((sum / nums.length).toFixed(2));
      const label =
        granularity === 'monthly' ? key.slice(0, 7) : key.slice(5); // MM-DD or YYYY-MM
      return {
        periodKey: key,
        label,
        value: granularity === 'daily' ? nums[nums.length - 1] : avg,
        average: overallAverage,
        target: metric.targetValue,
        count: nums.length,
      };
    });

  return {
    metric,
    points,
    overallAverage,
    latestValue: filtered[filtered.length - 1].value,
    minValue: Math.min(...allNums),
    maxValue: Math.max(...allNums),
  };
}
