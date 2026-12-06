import {
  validateHabitInput,
  type Category,
  type Habit,
  type HabitStatus,
  type MetricDefinition,
  type TrackingType,
} from '@/domain/habits/types';
import type { Reminder } from '@/domain/reminders/types';
import type { Schedule, ScheduleType } from '@/domain/schedules/types';
import { toLocalDate, type LocalDate } from '@/domain/shared/date';
import type { DataRepository, HabitWithDetails } from '../ports/repositories';

export interface CreateHabitCommand {
  name: string;
  description?: string;
  categoryId: string;
  icon: string;
  color: string;
  trackingType: TrackingType;
  startDate?: LocalDate;
  endDate?: LocalDate;
  goalDescription?: string;
  schedule: {
    type: ScheduleType;
    daysOfWeek?: number[];
    weeklyTarget?: number;
    monthlyTarget?: number;
    intervalDays?: number;
    restDaysOfWeek?: number[];
  };
  metrics?: Array<Omit<MetricDefinition, 'id' | 'habitId'>>;
  reminder?: {
    enabled: boolean;
    time: string;
    days: number[];
    message: string;
  };
}

export class HabitService {
  constructor(private readonly repo: DataRepository) {}

  async listHabitsWithDetails(): Promise<HabitWithDetails[]> {
    const [habits, schedules, allMetrics, reminders] = await Promise.all([
      this.repo.listHabits(),
      this.repo.listSchedules(),
      this.repo.listAllMetrics(),
      this.repo.listReminders(),
    ]);

    return habits.map((habit) => {
      const schedule = schedules.find((s) => s.habitId === habit.id) ?? {
        id: `sched-${habit.id}`,
        habitId: habit.id,
        type: 'daily',
      };
      const metrics = allMetrics
        .filter((m) => m.habitId === habit.id)
        .sort((a, b) => a.order - b.order);
      const reminder = reminders.find((r) => r.habitId === habit.id);
      return { habit, schedule, metrics, reminder };
    });
  }

  async createHabit(cmd: CreateHabitCommand): Promise<HabitWithDetails> {
    const startDate = cmd.startDate ?? toLocalDate();
    const errors = validateHabitInput({
      name: cmd.name,
      startDate,
      endDate: cmd.endDate,
      trackingType: cmd.trackingType,
      metrics: cmd.metrics,
    });
    if (errors.length > 0) {
      throw new Error(errors.join(' '));
    }

    const now = new Date().toISOString();
    const habitId = crypto.randomUUID();
    const habit: Habit = {
      id: habitId,
      name: cmd.name.trim(),
      description: cmd.description?.trim() || undefined,
      categoryId: cmd.categoryId,
      icon: cmd.icon,
      color: cmd.color,
      trackingType: cmd.trackingType,
      startDate,
      endDate: cmd.endDate || undefined,
      goalDescription: cmd.goalDescription?.trim() || undefined,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };

    const schedule: Schedule = {
      id: crypto.randomUUID(),
      habitId,
      type: cmd.schedule.type,
      daysOfWeek: cmd.schedule.daysOfWeek,
      weeklyTarget: cmd.schedule.weeklyTarget,
      monthlyTarget: cmd.schedule.monthlyTarget,
      intervalDays: cmd.schedule.intervalDays,
      restDaysOfWeek: cmd.schedule.restDaysOfWeek,
    };

    const metrics: MetricDefinition[] = (cmd.metrics ?? []).map((m, idx) => ({
      ...m,
      id: crypto.randomUUID(),
      habitId,
      order: m.order ?? idx,
    }));

    await this.repo.saveHabit(habit);
    await this.repo.saveSchedule(schedule);
    if (metrics.length > 0) {
      await this.repo.replaceMetricsForHabit(habitId, metrics);
    }

    let reminder: Reminder | undefined;
    if (cmd.reminder) {
      reminder = {
        id: crypto.randomUUID(),
        habitId,
        enabled: cmd.reminder.enabled,
        time: cmd.reminder.time,
        days: cmd.reminder.days,
        message: cmd.reminder.message || `Hora de tu hábito: ${habit.name}`,
      };
      await this.repo.saveReminder(reminder);
    }

    return { habit, schedule, metrics, reminder };
  }

  async updateHabit(
    habitId: string,
    cmd: Partial<CreateHabitCommand>
  ): Promise<HabitWithDetails> {
    const existing = await this.repo.getHabit(habitId);
    if (!existing) {
      throw new Error('Hábito no encontrado.');
    }

    const updated: Habit = {
      ...existing,
      name: cmd.name !== undefined ? cmd.name.trim() : existing.name,
      description:
        cmd.description !== undefined ? cmd.description.trim() || undefined : existing.description,
      categoryId: cmd.categoryId ?? existing.categoryId,
      icon: cmd.icon ?? existing.icon,
      color: cmd.color ?? existing.color,
      trackingType: cmd.trackingType ?? existing.trackingType,
      startDate: cmd.startDate ?? existing.startDate,
      endDate: cmd.endDate !== undefined ? cmd.endDate || undefined : existing.endDate,
      goalDescription:
        cmd.goalDescription !== undefined
          ? cmd.goalDescription.trim() || undefined
          : existing.goalDescription,
      updatedAt: new Date().toISOString(),
    };

    const existingMetrics = await this.repo.listMetricsByHabit(habitId);
    const errors = validateHabitInput({
      name: updated.name,
      startDate: updated.startDate,
      endDate: updated.endDate,
      trackingType: updated.trackingType,
      metrics: cmd.metrics ?? existingMetrics,
    });
    if (errors.length > 0) {
      throw new Error(errors.join(' '));
    }

    await this.repo.saveHabit(updated);

    let schedule = await this.repo.getScheduleByHabit(habitId);
    if (cmd.schedule) {
      schedule = {
        id: schedule?.id ?? crypto.randomUUID(),
        habitId,
        type: cmd.schedule.type,
        daysOfWeek: cmd.schedule.daysOfWeek,
        weeklyTarget: cmd.schedule.weeklyTarget,
        monthlyTarget: cmd.schedule.monthlyTarget,
        intervalDays: cmd.schedule.intervalDays,
        restDaysOfWeek: cmd.schedule.restDaysOfWeek,
        restDates: schedule?.restDates,
      };
      await this.repo.saveSchedule(schedule);
    }

    let metrics = existingMetrics;
    if (cmd.metrics) {
      metrics = cmd.metrics.map((m, idx) => ({
        ...m,
        id: (m as MetricDefinition).id ?? crypto.randomUUID(),
        habitId,
        order: m.order ?? idx,
      }));
      await this.repo.replaceMetricsForHabit(habitId, metrics);
    }

    let reminder = await this.repo.getReminderByHabit(habitId);
    if (cmd.reminder) {
      reminder = {
        id: reminder?.id ?? crypto.randomUUID(),
        habitId,
        enabled: cmd.reminder.enabled,
        time: cmd.reminder.time,
        days: cmd.reminder.days,
        message: cmd.reminder.message || `Hora de tu hábito: ${updated.name}`,
        lastTriggeredDate: reminder?.lastTriggeredDate,
      };
      await this.repo.saveReminder(reminder);
    }

    return {
      habit: updated,
      schedule: schedule ?? { id: `sched-${habitId}`, habitId, type: 'daily' },
      metrics,
      reminder,
    };
  }

  async setHabitStatus(habitId: string, status: HabitStatus): Promise<Habit> {
    const existing = await this.repo.getHabit(habitId);
    if (!existing) throw new Error('Hábito no encontrado.');
    const updated: Habit = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveHabit(updated);
    return updated;
  }

  async listCategories(): Promise<Category[]> {
    return this.repo.listCategories();
  }

  async createCategory(name: string, color: string, icon = 'star'): Promise<Category> {
    if (!name.trim()) throw new Error('El nombre de la categoría es obligatorio.');
    const cat: Category = {
      id: `cat-${crypto.randomUUID()}`,
      name: name.trim(),
      color,
      icon,
      isDefault: false,
    };
    await this.repo.saveCategory(cat);
    return cat;
  }
}
