import type { LocalDate } from '../shared/date';

export type CompletionStatus =
  | 'completed'
  | 'partial'
  | 'missed'
  | 'skipped'
  | 'unrecorded'
  | 'rest';

export interface HabitEntry {
  id: string;
  habitId: string;
  date: LocalDate;
  time?: string; // HH:mm optional
  booleanValue?: boolean;
  status: CompletionStatus;
  progressPercent: number; // 0..100
  note?: string;
  isHistoricalCorrection?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MetricValue {
  id: string;
  entryId: string;
  habitId: string;
  metricId: string;
  date: LocalDate;
  value: number;
}
