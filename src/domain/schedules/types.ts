import type { LocalDate } from '../shared/date';

export type ScheduleType =
  | 'daily'
  | 'specific_days'
  | 'weekly_target'
  | 'monthly_target'
  | 'interval'
  | 'custom';

export interface Schedule {
  id: string;
  habitId: string;
  type: ScheduleType;
  /** Days of week 0 (Sun) - 6 (Sat) for 'specific_days' or 'custom' */
  daysOfWeek?: number[];
  /** Target completions per week for 'weekly_target' */
  weeklyTarget?: number;
  /** Target completions per month for 'monthly_target' */
  monthlyTarget?: number;
  /** Repeat every N days for 'interval' */
  intervalDays?: number;
  /** Days of week designated as rest days 0-6 */
  restDaysOfWeek?: number[];
  /** Specific dates explicitly marked as rest days */
  restDates?: LocalDate[];
}
