import { describe, expect, it } from 'vitest';
import {
  buildMetricEvolutionSeries,
  calculateHabitCompliance,
} from '@/application/analytics/analyticsService';
import type { Habit, MetricDefinition } from '@/domain/habits/types';
import {
  evaluatePetEmotionalState,
  evaluateUnlockedMilestones,
  getPetSpecies,
  mapEmotionalStateToAnimation,
  registerPetSpecies,
} from '@/domain/pets/petEngine';
import type { Schedule } from '@/domain/schedules/types';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';

describe('Analytics Engine', () => {
  const habit: Habit = {
    id: 'h1',
    name: 'Lectura',
    categoryId: 'cat-reading',
    icon: 'book',
    color: '#BFD8F5',
    trackingType: 'numeric',
    startDate: '2026-12-01',
    status: 'active',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };

  const schedule: Schedule = {
    id: 's1',
    habitId: 'h1',
    type: 'daily',
    restDaysOfWeek: [0], // Sunday rest
  };

  it('computes compliance strictly on scheduled opportunities without penalizing rest days', () => {
    const entries: HabitEntry[] = [
      {
        id: 'e1',
        habitId: 'h1',
        date: '2026-12-04',
        status: 'completed',
        progressPercent: 100,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'e2',
        habitId: 'h1',
        date: '2026-12-05',
        status: 'completed',
        progressPercent: 100,
        createdAt: '',
        updatedAt: '',
      },
      // 2026-12-06 is Sunday (rest) -> should NOT break streak or reduce compliance
      {
        id: 'e3',
        habitId: 'h1',
        date: '2026-12-07',
        status: 'completed',
        progressPercent: 100,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const summary = calculateHabitCompliance({
      habit,
      schedule,
      entries,
      from: '2026-12-04',
      to: '2026-12-07',
      today: '2026-12-07',
    });

    expect(summary.scheduledOpportunities).toBe(3);
    expect(summary.completedCount).toBe(3);
    expect(summary.restCount).toBe(1);
    expect(summary.completionRate).toBe(100);
    expect(summary.currentStreak).toBe(3);
  });

  it('builds independent measurement series per metric without mixing units', () => {
    const pagesMetric: MetricDefinition = {
      id: 'm-pages',
      habitId: 'h1',
      name: 'Páginas',
      unit: 'págs',
      dataType: 'integer',
      targetValue: 20,
      desiredDirection: 'increase',
      order: 0,
    };
    const values: MetricValue[] = [
      { id: 'v1', entryId: 'e1', habitId: 'h1', metricId: 'm-pages', date: '2026-12-04', value: 10 },
      { id: 'v2', entryId: 'e2', habitId: 'h1', metricId: 'm-pages', date: '2026-12-05', value: 30 },
      { id: 'v3', entryId: 'e3', habitId: 'h1', metricId: 'm-other', date: '2026-12-05', value: 999 },
    ];

    const series = buildMetricEvolutionSeries({
      metric: pagesMetric,
      values,
      from: '2026-12-01',
      to: '2026-12-07',
      granularity: 'daily',
    });

    expect(series.points).toHaveLength(2);
    expect(series.overallAverage).toBe(20);
    expect(series.minValue).toBe(10);
    expect(series.maxValue).toBe(30);
  });
});

describe('Pet Engine', () => {
  it('evaluates emotional states non-punitively and maps animations', () => {
    expect(
      evaluatePetEmotionalState({
        recentCompletionRate: 80,
        daysSinceLastRecord: 0,
        hasRestToday: false,
        isNightTime: false,
        justRecoveredFromPause: false,
      })
    ).toBe('happy');

    expect(
      evaluatePetEmotionalState({
        recentCompletionRate: 20,
        daysSinceLastRecord: 1, // single missed day should not cause extreme sadness
        hasRestToday: false,
        isNightTime: false,
        justRecoveredFromPause: false,
      })
    ).toBe('neutral');

    expect(mapEmotionalStateToAnimation('happy')).toBe('happy');
    expect(mapEmotionalStateToAnimation('neutral', 'celebrate')).toBe('celebrate');
  });

  it('unlocks milestones and supports registering new species via config', () => {
    const unlocked = evaluateUnlockedMilestones({
      existing: [],
      distinctActiveDays: 7,
      totalCompleted: 10,
      daysSinceCreated: 10,
      recoveredFromPause: true,
    });
    expect(unlocked).toContain('first_day');
    expect(unlocked).toContain('first_week');
    expect(unlocked).toContain('ten_completed');
    expect(unlocked).toContain('recovery_after_pause');

    registerPetSpecies({
      id: 'capybara',
      name: 'Capibara',
      description: 'Amigable y sereno.',
      accentColor: '#B9E4CF',
      spritesheetPath: './sprites/capybara/spritesheet.png',
      frameWidth: 48,
      frameHeight: 48,
      animations: getPetSpecies('chinchilla').animations,
    });
    expect(getPetSpecies('capybara').name).toBe('Capibara');
    expect(getPetSpecies('lizard').name).toBe('Lagartija');
    expect(getPetSpecies('dino').name).toBe('Dinosaurio');
    expect(getPetSpecies('pencil').name).toBe('Lapicito');
  });
});
