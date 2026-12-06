import type { Category, Habit, MetricDefinition } from '@/domain/habits/types';
import type { Pet, PetEvent } from '@/domain/pets/types';
import type { Reminder } from '@/domain/reminders/types';
import type { Schedule } from '@/domain/schedules/types';
import type { AppSettings } from '@/domain/settings/types';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import type { LocalDate } from '@/domain/shared/date';

export interface HabitWithDetails {
  habit: Habit;
  schedule: Schedule;
  metrics: MetricDefinition[];
  reminder?: Reminder;
}

export interface DataRepository {
  // Categories
  listCategories(): Promise<Category[]>;
  saveCategory(category: Category): Promise<void>;

  // Habits
  listHabits(): Promise<Habit[]>;
  getHabit(id: string): Promise<Habit | undefined>;
  saveHabit(habit: Habit): Promise<void>;

  // Schedules
  getScheduleByHabit(habitId: string): Promise<Schedule | undefined>;
  listSchedules(): Promise<Schedule[]>;
  saveSchedule(schedule: Schedule): Promise<void>;

  // Metrics
  listMetricsByHabit(habitId: string): Promise<MetricDefinition[]>;
  listAllMetrics(): Promise<MetricDefinition[]>;
  replaceMetricsForHabit(habitId: string, metrics: MetricDefinition[]): Promise<void>;

  // Entries & MetricValues
  getEntry(habitId: string, date: LocalDate): Promise<HabitEntry | undefined>;
  listEntriesByHabit(habitId: string, from?: LocalDate, to?: LocalDate): Promise<HabitEntry[]>;
  listEntriesByDate(date: LocalDate): Promise<HabitEntry[]>;
  listEntriesInRange(from: LocalDate, to: LocalDate): Promise<HabitEntry[]>;
  saveEntry(entry: HabitEntry, metricValues?: MetricValue[]): Promise<void>;
  listMetricValuesByHabit(habitId: string, from?: LocalDate, to?: LocalDate): Promise<MetricValue[]>;
  listMetricValuesByEntry(entryId: string): Promise<MetricValue[]>;

  // Pets
  getPet(id: string): Promise<Pet | undefined>;
  listPets(): Promise<Pet[]>;
  savePet(pet: Pet): Promise<void>;
  listPetEvents(petId: string, limit?: number): Promise<PetEvent[]>;
  addPetEvent(event: PetEvent): Promise<void>;

  // Reminders
  getReminderByHabit(habitId: string): Promise<Reminder | undefined>;
  listReminders(): Promise<Reminder[]>;
  saveReminder(reminder: Reminder): Promise<void>;

  // Settings
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
}
