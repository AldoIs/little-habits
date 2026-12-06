import type { DataRepository } from '@/application/ports/repositories';
import type { Category, Habit, MetricDefinition } from '@/domain/habits/types';
import type { Pet, PetEvent } from '@/domain/pets/types';
import type { Reminder } from '@/domain/reminders/types';
import type { Schedule } from '@/domain/schedules/types';
import { DEFAULT_APP_SETTINGS, type AppSettings } from '@/domain/settings/types';
import type { LocalDate } from '@/domain/shared/date';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import type { LittleHabitsDatabase } from './db';

export class DexieDataRepository implements DataRepository {
  constructor(private readonly db: LittleHabitsDatabase) {}

  async listCategories(): Promise<Category[]> {
    return this.db.categories.toArray();
  }

  async saveCategory(category: Category): Promise<void> {
    await this.db.categories.put(category);
  }

  async listHabits(): Promise<Habit[]> {
    return this.db.habits.toArray();
  }

  async getHabit(id: string): Promise<Habit | undefined> {
    return this.db.habits.get(id);
  }

  async saveHabit(habit: Habit): Promise<void> {
    await this.db.habits.put(habit);
  }

  async getScheduleByHabit(habitId: string): Promise<Schedule | undefined> {
    return this.db.schedules.where('habitId').equals(habitId).first();
  }

  async listSchedules(): Promise<Schedule[]> {
    return this.db.schedules.toArray();
  }

  async saveSchedule(schedule: Schedule): Promise<void> {
    await this.db.schedules.put(schedule);
  }

  async listMetricsByHabit(habitId: string): Promise<MetricDefinition[]> {
    return this.db.metricDefinitions.where('habitId').equals(habitId).sortBy('order');
  }

  async listAllMetrics(): Promise<MetricDefinition[]> {
    return this.db.metricDefinitions.toArray();
  }

  async replaceMetricsForHabit(
    habitId: string,
    metrics: MetricDefinition[]
  ): Promise<void> {
    await this.db.transaction('rw', this.db.metricDefinitions, async () => {
      await this.db.metricDefinitions.where('habitId').equals(habitId).delete();
      if (metrics.length > 0) {
        await this.db.metricDefinitions.bulkPut(metrics);
      }
    });
  }

  async getEntry(habitId: string, date: LocalDate): Promise<HabitEntry | undefined> {
    return this.db.entries.where('[habitId+date]').equals([habitId, date]).first();
  }

  async listEntriesByHabit(
    habitId: string,
    from?: LocalDate,
    to?: LocalDate
  ): Promise<HabitEntry[]> {
    const all = await this.db.entries.where('habitId').equals(habitId).toArray();
    return all.filter((e) => (!from || e.date >= from) && (!to || e.date <= to));
  }

  async listEntriesByDate(date: LocalDate): Promise<HabitEntry[]> {
    return this.db.entries.where('date').equals(date).toArray();
  }

  async listEntriesInRange(from: LocalDate, to: LocalDate): Promise<HabitEntry[]> {
    return this.db.entries.where('date').between(from, to, true, true).toArray();
  }

  async saveEntry(entry: HabitEntry, metricValues?: MetricValue[]): Promise<void> {
    await this.db.transaction('rw', this.db.entries, this.db.metricValues, async () => {
      await this.db.entries.put(entry);
      if (metricValues !== undefined) {
        await this.db.metricValues.where('entryId').equals(entry.id).delete();
        if (metricValues.length > 0) {
          await this.db.metricValues.bulkPut(metricValues);
        }
      }
    });
  }

  async listMetricValuesByHabit(
    habitId: string,
    from?: LocalDate,
    to?: LocalDate
  ): Promise<MetricValue[]> {
    const all = await this.db.metricValues.where('habitId').equals(habitId).toArray();
    return all.filter((v) => (!from || v.date >= from) && (!to || v.date <= to));
  }

  async listMetricValuesByEntry(entryId: string): Promise<MetricValue[]> {
    return this.db.metricValues.where('entryId').equals(entryId).toArray();
  }

  async getPet(id: string): Promise<Pet | undefined> {
    return this.db.pets.get(id);
  }

  async listPets(): Promise<Pet[]> {
    return this.db.pets.toArray();
  }

  async savePet(pet: Pet): Promise<void> {
    await this.db.pets.put(pet);
  }

  async listPetEvents(petId: string, limit = 20): Promise<PetEvent[]> {
    const all = await this.db.petEvents.where('petId').equals(petId).sortBy('createdAt');
    return all.reverse().slice(0, limit);
  }

  async addPetEvent(event: PetEvent): Promise<void> {
    await this.db.petEvents.put(event);
  }

  async getReminderByHabit(habitId: string): Promise<Reminder | undefined> {
    return this.db.reminders.where('habitId').equals(habitId).first();
  }

  async listReminders(): Promise<Reminder[]> {
    return this.db.reminders.toArray();
  }

  async saveReminder(reminder: Reminder): Promise<void> {
    await this.db.reminders.put(reminder);
  }

  async getSettings(): Promise<AppSettings> {
    const found = await this.db.settings.get('app-settings');
    if (found) return found;
    return {
      ...DEFAULT_APP_SETTINGS,
      installedVersion: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0',
      updatedAt: new Date().toISOString(),
    };
  }

  async saveSettings(settings: AppSettings): Promise<void> {
    await this.db.settings.put(settings);
  }
}
