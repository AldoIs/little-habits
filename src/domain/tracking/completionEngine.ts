import type { Habit, MetricDefinition } from '../habits/types';
import type { Schedule } from '../schedules/types';
import { evaluateScheduleForDate } from '../schedules/scheduleEngine';
import type { LocalDate } from '../shared/date';
import type { CompletionStatus, HabitEntry, MetricValue } from './types';

export interface MetricEvaluation {
  metricId: string;
  metTarget: boolean;
  progressPercent: number;
}

/**
 * Evaluates a single numeric metric value against its definition and desired direction.
 * Never assumes a larger number always means progress.
 */
export function evaluateMetricValue(
  metric: MetricDefinition,
  value: number
): MetricEvaluation {
  const target = metric.targetValue;
  if (target === undefined || metric.desiredDirection === 'none') {
    // Recording a value without a numeric target counts as activity done
    return { metricId: metric.id, metTarget: true, progressPercent: 100 };
  }

  switch (metric.desiredDirection) {
    case 'increase':
    case 'minimum': {
      if (target <= 0) {
        return { metricId: metric.id, metTarget: value >= target, progressPercent: value >= target ? 100 : 0 };
      }
      const pct = Math.max(0, Math.min(100, Math.round((value / target) * 100)));
      return {
        metricId: metric.id,
        metTarget: value >= target,
        progressPercent: pct,
      };
    }
    case 'decrease': {
      const metTarget = value <= target;
      if (metTarget) {
        return { metricId: metric.id, metTarget: true, progressPercent: 100 };
      }
      // Closer to target = higher partial progress
      const ratio = value > 0 ? Math.max(0, Math.min(99, Math.round((target / value) * 100))) : 0;
      return { metricId: metric.id, metTarget: false, progressPercent: ratio };
    }
    case 'maintain': {
      const tolerance = metric.tolerance ?? 0;
      const diff = Math.abs(value - target);
      const metTarget = diff <= tolerance;
      if (metTarget) {
        return { metricId: metric.id, metTarget: true, progressPercent: 100 };
      }
      const scale = Math.max(1, Math.abs(target) * 0.25 + tolerance);
      const pct = Math.max(0, Math.min(99, Math.round((1 - diff / scale) * 100)));
      return { metricId: metric.id, metTarget: false, progressPercent: pct };
    }
  }
}

/**
 * Computes completion status & progress percentage for a habit entry.
 * Separates activity performed (partial) from objective achieved (completed).
 */
export function computeEntryCompletion(params: {
  habit: Pick<Habit, 'trackingType'>;
  metrics: MetricDefinition[];
  booleanValue?: boolean;
  metricValues?: Array<{ metricId: string; value: number }>;
  explicitAction?: 'skip' | 'rest';
}): { status: CompletionStatus; progressPercent: number } {
  const { habit, metrics, booleanValue, metricValues, explicitAction } = params;

  if (explicitAction === 'rest') {
    return { status: 'rest', progressPercent: 100 };
  }
  if (explicitAction === 'skip') {
    return { status: 'skipped', progressPercent: 0 };
  }

  if (habit.trackingType === 'boolean') {
    return booleanValue
      ? { status: 'completed', progressPercent: 100 }
      : { status: 'unrecorded', progressPercent: 0 };
  }

  const values = metricValues ?? [];
  if (values.length === 0) {
    return { status: 'unrecorded', progressPercent: 0 };
  }

  const evaluations: MetricEvaluation[] = [];
  for (const val of values) {
    const def = metrics.find((m) => m.id === val.metricId);
    if (def) {
      evaluations.push(evaluateMetricValue(def, val.value));
    }
  }

  if (evaluations.length === 0) {
    return { status: 'unrecorded', progressPercent: 0 };
  }

  const totalPct = evaluations.reduce((acc, e) => acc + e.progressPercent, 0);
  const avgPct = Math.round(totalPct / evaluations.length);

  const allRequiredMet =
    metrics.length > 0 &&
    metrics.every((m) => {
      const ev = evaluations.find((e) => e.metricId === m.id);
      return ev ? ev.metTarget : false;
    });

  if (allRequiredMet) {
    return { status: 'completed', progressPercent: 100 };
  }

  return {
    status: 'partial',
    progressPercent: Math.min(99, Math.max(1, avgPct)),
  };
}

/**
 * Resolves the effective status of a habit on a given date, distinguishing
 * unrecorded (today/future), missed (past scheduled without record), and rest.
 */
export function resolveDayStatus(params: {
  habit: Pick<Habit, 'startDate' | 'endDate' | 'status'>;
  schedule: Schedule;
  date: LocalDate;
  today: LocalDate;
  entry?: HabitEntry;
}): CompletionStatus {
  const { habit, schedule, date, today, entry } = params;
  const schedInfo = evaluateScheduleForDate(habit, schedule, date);

  if (entry) {
    return entry.status;
  }

  if (!schedInfo.isWithinActiveRange) {
    return 'unrecorded';
  }

  if (schedInfo.isRestDay) {
    return 'rest';
  }

  if (!schedInfo.isScheduled) {
    return 'unrecorded';
  }

  // Flexible weekly/monthly targets don't mark individual past days as missed automatically
  if (schedule.type === 'weekly_target' || schedule.type === 'monthly_target') {
    return 'unrecorded';
  }

  // Only past scheduled days without entry become 'missed'; today remains 'unrecorded' until day ends
  if (date < today) {
    return 'missed';
  }

  return 'unrecorded';
}

export function validateMetricValuesInput(
  metrics: MetricDefinition[],
  values: Array<Pick<MetricValue, 'metricId' | 'value'>>
): string[] {
  const errors: string[] = [];
  for (const v of values) {
    const def = metrics.find((m) => m.id === v.metricId);
    if (!def) continue;
    if (Number.isNaN(v.value)) {
      errors.push(`El valor para "${def.name}" debe ser un número válido.`);
      continue;
    }
    if (def.dataType === 'integer' && !Number.isInteger(v.value)) {
      errors.push(`"${def.name}" debe ser un número entero.`);
    }
    if (def.minAllowed !== undefined && v.value < def.minAllowed) {
      errors.push(`"${def.name}" debe ser al menos ${def.minAllowed} ${def.unit}.`);
    }
    if (def.maxAllowed !== undefined && v.value > def.maxAllowed) {
      errors.push(`"${def.name}" no puede superar ${def.maxAllowed} ${def.unit}.`);
    }
  }
  return errors;
}
