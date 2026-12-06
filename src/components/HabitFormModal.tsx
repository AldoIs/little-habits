import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import type { HabitWithDetails } from '@/application/ports/repositories';
import type {
  DesiredDirection,
  MetricDataType,
  MetricDefinition,
  TrackingType,
} from '@/domain/habits/types';
import type { ScheduleType } from '@/domain/schedules/types';
import { toLocalDate } from '@/domain/shared/date';

const PASTEL_COLORS = ['#B9E4CF', '#F6C8D7', '#BFD8F5', '#F9D99A', '#D9C8F2'];
const DAY_LABELS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

interface HabitPreset {
  label: string;
  name: string;
  categoryId: string;
  color: string;
  trackingType: TrackingType;
  scheduleType: ScheduleType;
  daysOfWeek?: number[];
  metrics?: DraftMetric[];
}

const HABIT_PRESETS: HabitPreset[] = [
  {
    label: 'Tomar agua',
    name: 'Tomar agua',
    categoryId: 'cat-health',
    color: '#B9E4CF',
    trackingType: 'boolean',
    scheduleType: 'daily',
  },
  {
    label: 'Leer 20 págs',
    name: 'Leer 20 páginas',
    categoryId: 'cat-reading',
    color: '#BFD8F5',
    trackingType: 'numeric',
    scheduleType: 'daily',
    metrics: [
      {
        name: 'Páginas',
        unit: 'págs',
        dataType: 'integer',
        targetValue: '20',
        desiredDirection: 'increase',
      },
    ],
  },
  {
    label: 'Ejercicio 30 min',
    name: 'Hacer ejercicio',
    categoryId: 'cat-exercise',
    color: '#F9D99A',
    trackingType: 'numeric',
    scheduleType: 'specific_days',
    daysOfWeek: [1, 3, 5],
    metrics: [
      {
        name: 'Tiempo',
        unit: 'min',
        dataType: 'integer',
        targetValue: '30',
        desiredDirection: 'increase',
      },
    ],
  },
  {
    label: 'Dormir 8 h',
    name: 'Dormir bien',
    categoryId: 'cat-wellness',
    color: '#D9C8F2',
    trackingType: 'numeric',
    scheduleType: 'daily',
    metrics: [
      {
        name: 'Horas de sueño',
        unit: 'h',
        dataType: 'decimal',
        targetValue: '8',
        desiredDirection: 'minimum',
      },
    ],
  },
];

interface HabitFormModalProps {
  editing?: HabitWithDetails;
  onClose: () => void;
}

interface DraftMetric {
  id?: string;
  name: string;
  unit: string;
  dataType: MetricDataType;
  targetValue: string;
  desiredDirection: DesiredDirection;
}

export const HabitFormModal: React.FC<HabitFormModalProps> = ({ editing, onClose }) => {
  const { categories, habitService, refreshAll } = useApp();

  const [name, setName] = useState(editing?.habit.name ?? '');
  const [description, setDescription] = useState(editing?.habit.description ?? '');
  const [categoryId, setCategoryId] = useState(
    editing?.habit.categoryId ?? categories[0]?.id ?? 'cat-health'
  );
  const [color, setColor] = useState(editing?.habit.color ?? PASTEL_COLORS[0]);
  const [trackingType, setTrackingType] = useState<TrackingType>(
    editing?.habit.trackingType ?? 'boolean'
  );
  const [startDate, setStartDate] = useState(editing?.habit.startDate ?? toLocalDate());
  const [scheduleType, setScheduleType] = useState<ScheduleType>(
    editing?.schedule.type ?? 'daily'
  );
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    editing?.schedule.daysOfWeek ?? [1, 3, 5]
  );
  const [restDaysOfWeek, setRestDaysOfWeek] = useState<number[]>(
    editing?.schedule.restDaysOfWeek ?? []
  );
  const [weeklyTarget, setWeeklyTarget] = useState(
    String(editing?.schedule.weeklyTarget ?? 3)
  );
  const [monthlyTarget, setMonthlyTarget] = useState(
    String(editing?.schedule.monthlyTarget ?? 8)
  );
  const [intervalDays, setIntervalDays] = useState(
    String(editing?.schedule.intervalDays ?? 2)
  );

  const [metrics, setMetrics] = useState<DraftMetric[]>(() => {
    if (editing && editing.metrics.length > 0) {
      return editing.metrics.map((m) => ({
        id: m.id,
        name: m.name,
        unit: m.unit,
        dataType: m.dataType,
        targetValue: m.targetValue !== undefined ? String(m.targetValue) : '',
        desiredDirection: m.desiredDirection,
      }));
    }
    return [
      {
        name: 'Cantidad',
        unit: 'min',
        dataType: 'integer',
        targetValue: '20',
        desiredDirection: 'increase',
      },
    ];
  });

  const [reminderEnabled, setReminderEnabled] = useState(
    editing?.reminder?.enabled ?? false
  );
  const [reminderTime, setReminderTime] = useState(editing?.reminder?.time ?? '09:00');
  const [reminderMessage, setReminderMessage] = useState(
    editing?.reminder?.message ?? ''
  );

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleDay = (list: number[], setList: (v: number[]) => void, day: number) => {
    setList(list.includes(day) ? list.filter((d) => d !== day) : [...list, day]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const preparedMetrics: Array<Omit<MetricDefinition, 'id' | 'habitId'>> =
        trackingType === 'boolean'
          ? []
          : (trackingType === 'numeric' ? metrics.slice(0, 1) : metrics).map((m, idx) => ({
              name: m.name,
              unit: m.unit,
              dataType: m.dataType,
              targetValue: m.targetValue !== '' ? Number(m.targetValue) : undefined,
              desiredDirection: m.desiredDirection,
              order: idx,
            }));

      const payload = {
        name,
        description,
        categoryId,
        icon: 'star',
        color,
        trackingType,
        startDate,
        schedule: {
          type: scheduleType,
          daysOfWeek:
            scheduleType === 'specific_days' || scheduleType === 'custom'
              ? daysOfWeek
              : undefined,
          weeklyTarget: scheduleType === 'weekly_target' ? Number(weeklyTarget) : undefined,
          monthlyTarget:
            scheduleType === 'monthly_target' ? Number(monthlyTarget) : undefined,
          intervalDays: scheduleType === 'interval' ? Number(intervalDays) : undefined,
          restDaysOfWeek,
        },
        metrics: preparedMetrics,
        reminder: {
          enabled: reminderEnabled,
          time: reminderTime,
          days: [0, 1, 2, 3, 4, 5, 6],
          message: reminderMessage || `Hora de tu hábito: ${name}`,
        },
      };

      if (editing) {
        await habitService.updateHabit(editing.habit.id, payload);
      } else {
        await habitService.createHabit(payload);
      }
      await refreshAll();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar el hábito.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-2">
      <form
        onSubmit={handleSubmit}
        className="pixel-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 bg-[#FFFDF8]"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold">
            {editing ? 'Editar hábito' : 'Nuevo hábito'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[#2D2424] bg-[#FFF1D6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {!editing && (
            <div>
              <span className="block text-[11px] font-bold uppercase mb-1 text-[#5C4D4D]">
                Plantillas rápidas
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setName(preset.name);
                      setCategoryId(preset.categoryId);
                      setColor(preset.color);
                      setTrackingType(preset.trackingType);
                      setScheduleType(preset.scheduleType);
                      if (preset.daysOfWeek) setDaysOfWeek(preset.daysOfWeek);
                      if (preset.metrics) setMetrics(preset.metrics);
                    }}
                    className="pixel-btn pastel-chip px-2.5 py-1 text-[11px]"
                    style={{ backgroundColor: preset.color }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Nombre *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Leer 20 páginas"
              className="w-full px-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Descripción</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional"
              className="w-full px-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Categoría</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-2 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase mb-1">Inicio</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Color</label>
            <div className="flex gap-2">
              {PASTEL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg border-2 ${
                    color === c ? 'border-[#2D2424] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase mb-1">
              Tipo de seguimiento
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['boolean', 'Sí / No'],
                  ['numeric', 'Numérico'],
                  ['multi-metric', 'Multimétrica'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setTrackingType(val)}
                  className={`pixel-btn py-2 text-xs ${
                    trackingType === val ? 'bg-[#F9D99A]' : 'bg-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {trackingType !== 'boolean' && (
            <div className="p-3 rounded-lg border-2 border-[#2D2424] bg-[#FFF1D6]/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Métricas</span>
                {trackingType === 'multi-metric' && (
                  <button
                    type="button"
                    onClick={() =>
                      setMetrics((prev) => [
                        ...prev,
                        {
                          name: '',
                          unit: '',
                          dataType: 'decimal',
                          targetValue: '',
                          desiredDirection: 'increase',
                        },
                      ])
                    }
                    className="pixel-btn px-2 py-1 text-xs bg-[#B9E4CF] flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Añadir
                  </button>
                )}
              </div>

              {(trackingType === 'numeric' ? metrics.slice(0, 1) : metrics).map((m, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2 p-2 bg-white rounded border border-[#2D2424]">
                  <input
                    required
                    placeholder="Nombre (ej. Páginas)"
                    value={m.name}
                    onChange={(e) => {
                      const next = [...metrics];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setMetrics(next);
                    }}
                    className="px-2 py-1 border border-[#2D2424] rounded text-xs"
                  />
                  <input
                    placeholder="Unidad (ej. págs, kg)"
                    value={m.unit}
                    onChange={(e) => {
                      const next = [...metrics];
                      next[idx] = { ...next[idx], unit: e.target.value };
                      setMetrics(next);
                    }}
                    className="px-2 py-1 border border-[#2D2424] rounded text-xs"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="Objetivo (opcional)"
                    value={m.targetValue}
                    onChange={(e) => {
                      const next = [...metrics];
                      next[idx] = { ...next[idx], targetValue: e.target.value };
                      setMetrics(next);
                    }}
                    className="px-2 py-1 border border-[#2D2424] rounded text-xs"
                  />
                  <div className="flex gap-1">
                    <select
                      value={m.desiredDirection}
                      onChange={(e) => {
                        const next = [...metrics];
                        next[idx] = {
                          ...next[idx],
                          desiredDirection: e.target.value as DesiredDirection,
                        };
                        setMetrics(next);
                      }}
                      className="flex-1 px-1 py-1 border border-[#2D2424] rounded text-xs"
                    >
                      <option value="increase">Aumentar</option>
                      <option value="decrease">Reducir</option>
                      <option value="maintain">Mantener</option>
                      <option value="minimum">Mínimo</option>
                      <option value="none">Sin meta</option>
                    </select>
                    {trackingType === 'multi-metric' && metrics.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMetrics((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-red-700"
                        aria-label="Eliminar métrica"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1">Frecuencia</label>
            <select
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value as ScheduleType)}
              className="w-full px-2 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
            >
              <option value="daily">Todos los días</option>
              <option value="specific_days">Días específicos</option>
              <option value="weekly_target">Meta semanal flexible</option>
              <option value="monthly_target">Meta mensual flexible</option>
              <option value="interval">Cada N días</option>
            </select>
          </div>

          {(scheduleType === 'specific_days' || scheduleType === 'custom') && (
            <div className="flex gap-1 justify-between">
              {DAY_LABELS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => toggleDay(daysOfWeek, setDaysOfWeek, idx)}
                  className={`w-9 h-9 rounded-lg border-2 border-[#2D2424] text-xs font-bold ${
                    daysOfWeek.includes(idx) ? 'bg-[#BFD8F5]' : 'bg-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}

          {scheduleType === 'weekly_target' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Veces por semana</label>
              <input
                type="number"
                min={1}
                max={7}
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(e.target.value)}
                className="w-24 px-2 py-1 border-2 border-[#2D2424] rounded bg-white text-sm"
              />
            </div>
          )}

          {scheduleType === 'monthly_target' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Veces por mes</label>
              <input
                type="number"
                min={1}
                max={31}
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                className="w-24 px-2 py-1 border-2 border-[#2D2424] rounded bg-white text-sm"
              />
            </div>
          )}

          {scheduleType === 'interval' && (
            <div>
              <label className="block text-xs font-semibold mb-1">Cada cuántos días</label>
              <input
                type="number"
                min={1}
                max={30}
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
                className="w-24 px-2 py-1 border-2 border-[#2D2424] rounded bg-white text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase mb-1">
              Días de descanso (no cuentan como incumplimiento)
            </label>
            <div className="flex gap-1 justify-between">
              {DAY_LABELS.map((lbl, idx) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => toggleDay(restDaysOfWeek, setRestDaysOfWeek, idx)}
                  className={`w-9 h-9 rounded-lg border-2 border-[#2D2424] text-xs font-bold ${
                    restDaysOfWeek.includes(idx) ? 'bg-[#D9C8F2]' : 'bg-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-lg border-2 border-[#2D2424] bg-[#BFD8F5]/30 space-y-2">
            <label className="flex items-center gap-2 text-xs font-bold uppercase cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
              />
              Recordatorio opcional
            </label>
            {reminderEnabled && (
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-2 py-1 border border-[#2D2424] rounded bg-white text-xs"
                />
                <input
                  placeholder="Mensaje personalizado"
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  className="col-span-2 px-2 py-1 border border-[#2D2424] rounded bg-white text-xs"
                />
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-100 border border-red-400 rounded p-2 mt-3">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="pixel-btn flex-1 py-2.5 bg-[#B9E4CF] text-sm"
          >
            {saving ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear hábito'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn px-4 py-2.5 bg-white text-sm"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
};
