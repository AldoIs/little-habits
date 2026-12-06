import { describe, expect, it } from 'vitest';
import type { Habit, MetricDefinition } from '@/domain/habits/types';
import {
  countScheduledOpportunities,
  evaluateScheduleForDate,
} from '@/domain/schedules/scheduleEngine';
import type { Schedule } from '@/domain/schedules/types';
import { addDays, parseLocalDate, toLocalDate } from '@/domain/shared/date';
import {
  computeEntryCompletion,
  evaluateMetricValue,
  resolveDayStatus,
} from '@/domain/tracking/completionEngine';

const baseHabit: Habit = {
  id: 'h-1',
  name: 'Leer',
  categoryId: 'cat-reading',
  icon: 'book',
  color: '#BFD8F5',
  trackingType: 'numeric',
  startDate: '2026-12-01',
  status: 'active',
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

describe('LocalDate & Schedule Engine', () => {
  it('handles local dates without timezone shift', () => {
    const d = parseLocalDate('2026-12-06');
    expect(toLocalDate(d)).toBe('2026-12-06');
    expect(addDays('2026-12-06', 1)).toBe('2026-12-07');
  });

  it('evaluates daily, specific_days, interval, and rest days', () => {
    const specific: Schedule = {
      id: 's1',
      habitId: 'h-1',
      type: 'specific_days',
      daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
      restDaysOfWeek: [0], // Sunday
    };

    // 2026-12-06 is Sunday
    expect(evaluateScheduleForDate(baseHabit, specific, '2026-12-06')).toMatchObject({
      isRestDay: true,
      isScheduled: false,
    });
    // 2026-12-07 is Monday
    expect(evaluateScheduleForDate(baseHabit, specific, '2026-12-07')).toMatchObject({
      isRestDay: false,
      isScheduled: true,
    });
    // 2026-12-08 is Tuesday
    expect(evaluateScheduleForDate(baseHabit, specific, '2026-12-08')).toMatchObject({
      isRestDay: false,
      isScheduled: false,
    });

    const interval: Schedule = {
      id: 's2',
      habitId: 'h-1',
      type: 'interval',
      intervalDays: 2,
    };
    expect(evaluateScheduleForDate(baseHabit, interval, '2026-12-01').isScheduled).toBe(true);
    expect(evaluateScheduleForDate(baseHabit, interval, '2026-12-02').isScheduled).toBe(false);
    expect(evaluateScheduleForDate(baseHabit, interval, '2026-12-03').isScheduled).toBe(true);
  });

  it('counts weekly and monthly targets excluding rest days', () => {
    const weekly: Schedule = {
      id: 's-w',
      habitId: 'h-1',
      type: 'weekly_target',
      weeklyTarget: 3,
      restDaysOfWeek: [0],
    };
    // Full week 2026-12-07 (Mon) to 2026-12-13 (Sun) -> 6 available days, target 3
    expect(countScheduledOpportunities(baseHabit, weekly, '2026-12-07', '2026-12-13')).toBe(3);

    const monthly: Schedule = {
      id: 's-m',
      habitId: 'h-1',
      type: 'monthly_target',
      monthlyTarget: 4,
    };
    expect(countScheduledOpportunities(baseHabit, monthly, '2026-12-01', '2026-12-31')).toBe(4);
  });
});

describe('Tracking & Completion Engine', () => {
  it('supports boolean tracking', () => {
    expect(
      computeEntryCompletion({
        habit: { trackingType: 'boolean' },
        metrics: [],
        booleanValue: true,
      })
    ).toEqual({ status: 'completed', progressPercent: 100 });
  });

  it('distinguishes partial numeric progress from objective completion', () => {
    const metric: MetricDefinition = {
      id: 'm1',
      habitId: 'h-1',
      name: 'Páginas',
      unit: 'págs',
      dataType: 'integer',
      targetValue: 20,
      desiredDirection: 'increase',
      order: 0,
    };
    const res = computeEntryCompletion({
      habit: { trackingType: 'numeric' },
      metrics: [metric],
      metricValues: [{ metricId: 'm1', value: 12 }],
    });
    expect(res).toEqual({ status: 'partial', progressPercent: 60 });
  });

  it('supports decrease and maintain desired directions without assuming larger is better', () => {
    const decreaseMetric: MetricDefinition = {
      id: 'm-dec',
      habitId: 'h-1',
      name: 'Azúcar',
      unit: 'g',
      dataType: 'integer',
      targetValue: 25,
      desiredDirection: 'decrease',
      order: 0,
    };
    expect(evaluateMetricValue(decreaseMetric, 20).metTarget).toBe(true);
    expect(evaluateMetricValue(decreaseMetric, 40).metTarget).toBe(false);

    const maintainMetric: MetricDefinition = {
      id: 'm-main',
      habitId: 'h-1',
      name: 'Peso',
      unit: 'kg',
      dataType: 'decimal',
      targetValue: 70,
      tolerance: 1,
      desiredDirection: 'maintain',
      order: 1,
    };
    expect(evaluateMetricValue(maintainMetric, 70.5).metTarget).toBe(true);
    expect(evaluateMetricValue(maintainMetric, 74).metTarget).toBe(false);
  });

  it('supports multi-metric tracking where all targets must be met for completed', () => {
    const metrics: MetricDefinition[] = [
      {
        id: 'm1',
        habitId: 'h-1',
        name: 'Páginas',
        unit: 'págs',
        dataType: 'integer',
        targetValue: 20,
        desiredDirection: 'increase',
        order: 0,
      },
      {
        id: 'm2',
        habitId: 'h-1',
        name: 'Tiempo',
        unit: 'min',
        dataType: 'integer',
        targetValue: 30,
        desiredDirection: 'increase',
        order: 1,
      },
    ];

    const partial = computeEntryCompletion({
      habit: { trackingType: 'multi-metric' },
      metrics,
      metricValues: [
        { metricId: 'm1', value: 20 },
        { metricId: 'm2', value: 15 },
      ],
    });
    expect(partial.status).toBe('partial');

    const completed = computeEntryCompletion({
      habit: { trackingType: 'multi-metric' },
      metrics,
      metricValues: [
        { metricId: 'm1', value: 20 },
        { metricId: 'm2', value: 30 },
      ],
    });
    expect(completed).toEqual({ status: 'completed', progressPercent: 100 });
  });

  it('distinguishes unrecorded today, missed past, and rest days', () => {
    const sched: Schedule = {
      id: 's1',
      habitId: 'h-1',
      type: 'daily',
      restDaysOfWeek: [0],
    };
    expect(
      resolveDayStatus({
        habit: baseHabit,
        schedule: sched,
        date: '2026-12-06', // Sunday = rest
        today: '2026-12-06',
      })
    ).toBe('rest');

    expect(
      resolveDayStatus({
        habit: baseHabit,
        schedule: sched,
        date: '2026-12-05', // Past scheduled without entry
        today: '2026-12-06',
      })
    ).toBe('missed');

    expect(
      resolveDayStatus({
        habit: baseHabit,
        schedule: sched,
        date: '2026-12-07', // Future/today unrecorded
        today: '2026-12-07',
      })
    ).toBe('unrecorded');
  });
});
