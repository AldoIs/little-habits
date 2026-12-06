import type { LocalDate } from '../shared/date';

export type TrackingType = 'boolean' | 'numeric' | 'multi-metric';
export type HabitStatus = 'active' | 'paused' | 'archived';

export type DesiredDirection = 'increase' | 'decrease' | 'maintain' | 'minimum' | 'none';
export type MetricDataType = 'integer' | 'decimal';

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
}

export interface MetricDefinition {
  id: string;
  habitId: string;
  name: string;
  unit: string;
  dataType: MetricDataType;
  targetValue?: number;
  desiredDirection: DesiredDirection;
  minAllowed?: number;
  maxAllowed?: number;
  tolerance?: number; // used for 'maintain' direction
  order: number;
}

export interface Habit {
  id: string;
  name: string;
  description?: string;
  categoryId: string;
  icon: string;
  color: string;
  trackingType: TrackingType;
  startDate: LocalDate;
  endDate?: LocalDate;
  goalDescription?: string;
  status: HabitStatus;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-health', name: 'Salud', color: '#B9E4CF', icon: 'heart', isDefault: true },
  { id: 'cat-wellness', name: 'Bienestar', color: '#F6C8D7', icon: 'sparkles', isDefault: true },
  { id: 'cat-reading', name: 'Lectura', color: '#BFD8F5', icon: 'book', isDefault: true },
  { id: 'cat-learning', name: 'Aprendizaje', color: '#D9C8F2', icon: 'graduation-cap', isDefault: true },
  { id: 'cat-exercise', name: 'Ejercicio', color: '#F9D99A', icon: 'dumbbell', isDefault: true },
  { id: 'cat-nutrition', name: 'Alimentación', color: '#B9E4CF', icon: 'apple', isDefault: true },
  { id: 'cat-finance', name: 'Finanzas', color: '#F9D99A', icon: 'coins', isDefault: true },
  { id: 'cat-spirituality', name: 'Espiritualidad', color: '#D9C8F2', icon: 'sun', isDefault: true },
  { id: 'cat-home', name: 'Hogar', color: '#BFD8F5', icon: 'home', isDefault: true },
  { id: 'cat-personal', name: 'Personal', color: '#F6C8D7', icon: 'star', isDefault: true },
];

export function validateHabitInput(input: {
  name: string;
  startDate: LocalDate;
  endDate?: LocalDate;
  trackingType: TrackingType;
  metrics?: Array<Omit<MetricDefinition, 'id' | 'habitId'>>;
}): string[] {
  const errors: string[] = [];
  if (!input.name.trim()) {
    errors.push('El nombre del hábito es obligatorio.');
  }
  if (input.endDate && input.endDate < input.startDate) {
    errors.push('La fecha de finalización no puede ser anterior a la fecha de inicio.');
  }
  if (input.trackingType === 'numeric' || input.trackingType === 'multi-metric') {
    const metrics = input.metrics ?? [];
    if (metrics.length === 0) {
      errors.push('Los hábitos numéricos o multimétrica requieren al menos una métrica.');
    }
    if (input.trackingType === 'numeric' && metrics.length > 1) {
      errors.push('Un hábito numérico simple solo debe tener una métrica.');
    }
    for (const m of metrics) {
      if (!m.name.trim()) {
        errors.push('Cada métrica debe tener un nombre.');
      }
      if (
        m.minAllowed !== undefined &&
        m.maxAllowed !== undefined &&
        m.minAllowed > m.maxAllowed
      ) {
        errors.push(`El rango permitido de "${m.name}" es inválido.`);
      }
    }
  }
  return errors;
}
