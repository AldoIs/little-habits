import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { HabitWithDetails } from '@/application/ports/repositories';
import type { LocalDate } from '@/domain/shared/date';
import type { HabitEntry, MetricValue } from '@/domain/tracking/types';
import { useApp } from '@/app/AppContext';

interface HabitLogModalProps {
  habitDetails: HabitWithDetails;
  date: LocalDate;
  existingEntry?: HabitEntry;
  onClose: () => void;
}

export const HabitLogModal: React.FC<HabitLogModalProps> = ({
  habitDetails,
  date,
  existingEntry,
  onClose,
}) => {
  const { repo, recordHabit } = useApp();
  const { habit, metrics } = habitDetails;

  const [booleanVal, setBooleanVal] = useState<boolean>(existingEntry?.booleanValue ?? true);
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string>(existingEntry?.note ?? '');
  const [error, setError] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (existingEntry) {
        const mvs: MetricValue[] = await repo.listMetricValuesByEntry(existingEntry.id);
        if (!mounted) return;
        const map: Record<string, string> = {};
        for (const mv of mvs) {
          map[mv.metricId] = String(mv.value);
        }
        setValues(map);
      } else {
        const map: Record<string, string> = {};
        for (const m of metrics) {
          map[m.id] = m.targetValue !== undefined ? String(m.targetValue) : '';
        }
        setValues(map);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [existingEntry, metrics, repo]);

  const handleSave = async (explicitAction?: 'skip' | 'rest') => {
    setError('');
    setSaving(true);
    try {
      if (explicitAction) {
        await recordHabit({
          habitId: habit.id,
          date,
          explicitAction,
          note,
        });
        onClose();
        return;
      }

      if (habit.trackingType === 'boolean') {
        await recordHabit({
          habitId: habit.id,
          date,
          booleanValue: booleanVal,
          note,
        });
      } else {
        const parsed = metrics.map((m) => {
          const raw = values[m.id];
          const num = Number(raw);
          return { metricId: m.id, value: raw === '' || raw === undefined ? NaN : num };
        });
        await recordHabit({
          habitId: habit.id,
          date,
          metricValues: parsed,
          note,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el registro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-3">
      <div className="pixel-card w-full max-w-md p-4 bg-[#FFFDF8]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-bold">{habit.name}</h3>
            <p className="text-xs text-[#5C4D4D]">Registro para {date}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[#2D2424] bg-[#FFF1D6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {habit.trackingType === 'boolean' ? (
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setBooleanVal(true)}
              className={`pixel-btn flex-1 py-2.5 text-sm ${
                booleanVal ? 'bg-[#B9E4CF]' : 'bg-white'
              }`}
            >
              Completado
            </button>
            <button
              type="button"
              onClick={() => setBooleanVal(false)}
              className={`pixel-btn flex-1 py-2.5 text-sm ${
                !booleanVal ? 'bg-[#F6C8D7]' : 'bg-white'
              }`}
            >
              Sin registrar
            </button>
          </div>
        ) : (
          <div className="space-y-3 mb-4">
            {metrics.map((m) => (
              <div key={m.id}>
                <label className="block text-sm font-semibold mb-1">
                  {m.name} ({m.unit || 'u.'})
                  {m.targetValue !== undefined && (
                    <span className="text-xs font-normal text-[#5C4D4D] ml-1">
                      · Objetivo: {m.targetValue}
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  step={m.dataType === 'decimal' ? '0.1' : '1'}
                  value={values[m.id] ?? ''}
                  onChange={(e) => setValues((prev) => ({ ...prev, [m.id]: e.target.value }))}
                  className="w-full px-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
                  placeholder={`Ingresa ${m.name.toLowerCase()}`}
                />
              </div>
            ))}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-semibold mb-1">Nota del día (opcional)</label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="¿Cómo te sentiste o qué avanzaste hoy?"
            className="w-full px-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
          />
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-100 border border-red-400 rounded p-2 mb-3">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="pixel-btn flex-1 py-2.5 px-4 bg-[#B9E4CF] text-sm"
          >
            {saving ? 'Guardando...' : 'Guardar registro'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('rest')}
            className="pixel-btn py-2.5 px-3 bg-[#BFD8F5] text-xs"
          >
            Descanso
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('skip')}
            className="pixel-btn py-2.5 px-3 bg-[#D9C8F2] text-xs"
          >
            Omitir
          </button>
        </div>
      </div>
    </div>
  );
};
