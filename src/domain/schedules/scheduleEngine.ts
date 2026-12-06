import {
  diffDays,
  enumerateDates,
  getDayOfWeek,
  getMonthEnd,
  getMonthStart,
  getWeekEnd,
  getWeekStart,
  type LocalDate,
} from '../shared/date';
import type { Habit } from '../habits/types';
import type { Schedule } from './types';

export interface DayScheduleInfo {
  date: LocalDate;
  isWithinActiveRange: boolean;
  isRestDay: boolean;
  isScheduled: boolean;
}

/**
 * Evaluates whether a habit is scheduled or on a rest day for a specific local date.
 * Rest days NEVER count as missed opportunities.
 */
export function evaluateScheduleForDate(
  habit: Pick<Habit, 'startDate' | 'endDate' | 'status'>,
  schedule: Schedule,
  date: LocalDate
): DayScheduleInfo {
  const isWithinActiveRange =
    date >= habit.startDate && (!habit.endDate || date <= habit.endDate);

  if (!isWithinActiveRange) {
    return { date, isWithinActiveRange: false, isRestDay: false, isScheduled: false };
  }

  const dow = getDayOfWeek(date);
  const isRestByDate = schedule.restDates?.includes(date) ?? false;
  const isRestByDow = schedule.restDaysOfWeek?.includes(dow) ?? false;
  const isRestDay = isRestByDate || isRestByDow;

  if (isRestDay) {
    return { date, isWithinActiveRange: true, isRestDay: true, isScheduled: false };
  }

  let isScheduled = false;
  switch (schedule.type) {
    case 'daily':
      isScheduled = true;
      break;
    case 'specific_days':
    case 'custom':
      isScheduled = (schedule.daysOfWeek ?? []).includes(dow);
      break;
    case 'interval': {
      const interval = Math.max(1, schedule.intervalDays ?? 1);
      const delta = diffDays(habit.startDate, date);
      isScheduled = delta >= 0 && delta % interval === 0;
      break;
    }
    case 'weekly_target':
    case 'monthly_target':
      // Flexible target habits are available any non-rest day within the period
      isScheduled = true;
      break;
  }

  return { date, isWithinActiveRange: true, isRestDay: false, isScheduled };
}

/**
 * Counts scheduled opportunities in a date range, respecting flexible weekly/monthly targets
 * and excluding rest days.
 */
export function countScheduledOpportunities(
  habit: Pick<Habit, 'startDate' | 'endDate' | 'status'>,
  schedule: Schedule,
  from: LocalDate,
  to: LocalDate
): number {
  const dates = enumerateDates(from, to);
  if (dates.length === 0) return 0;

  if (schedule.type === 'weekly_target') {
    const target = Math.max(1, schedule.weeklyTarget ?? 1);
    const weeks = new Map<LocalDate, number>();
    for (const d of dates) {
      const info = evaluateScheduleForDate(habit, schedule, d);
      if (info.isScheduled) {
        const ws = getWeekStart(d);
        weeks.set(ws, (weeks.get(ws) ?? 0) + 1);
      }
    }
    let total = 0;
    for (const availableDays of weeks.values()) {
      total += Math.min(target, availableDays);
    }
    return total;
  }

  if (schedule.type === 'monthly_target') {
    const target = Math.max(1, schedule.monthlyTarget ?? 1);
    const months = new Map<LocalDate, number>();
    for (const d of dates) {
      const info = evaluateScheduleForDate(habit, schedule, d);
      if (info.isScheduled) {
        const ms = getMonthStart(d);
        months.set(ms, (months.get(ms) ?? 0) + 1);
      }
    }
    let total = 0;
    for (const availableDays of months.values()) {
      total += Math.min(target, availableDays);
    }
    return total;
  }

  return dates.filter((d) => evaluateScheduleForDate(habit, schedule, d).isScheduled).length;
}

export function getPeriodBounds(
  type: 'week' | 'month',
  date: LocalDate
): { start: LocalDate; end: LocalDate } {
  return type === 'week'
    ? { start: getWeekStart(date), end: getWeekEnd(date) }
    : { start: getMonthStart(date), end: getMonthEnd(date) };
}
