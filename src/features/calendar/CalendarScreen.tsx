import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3 } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import type { HabitWithDetails } from '@/application/ports/repositories';
import { HabitLogModal } from '@/components/HabitLogModal';
import {
  enumerateDates,
  getMonthEnd,
  getMonthStart,
  parseLocalDate,
  toLocalDate,
  type LocalDate,
} from '@/domain/shared/date';
import { resolveDayStatus } from '@/domain/tracking/completionEngine';
import type { CompletionStatus, HabitEntry } from '@/domain/tracking/types';

const STATUS_DOT_COLOR: Record<CompletionStatus, string> = {
  completed: '#B9E4CF',
  partial: '#F9D99A',
  missed: '#F6C8D7',
  rest: '#D9C8F2',
  skipped: '#E5E7EB',
  unrecorded: '#FFFFFF',
};

export const CalendarScreen: React.FC = () => {
  const { habits, repo } = useApp();
  const today = toLocalDate();
  const [cursorDate, setCursorDate] = useState<LocalDate>(getMonthStart(today));
  const [selectedDate, setSelectedDate] = useState<LocalDate>(today);
  const [entries, setEntries] = useState<HabitEntry[]>([]);
  const [editingHabit, setEditingHabit] = useState<HabitWithDetails | null>(null);

  const monthStart = getMonthStart(cursorDate);
  const monthEnd = getMonthEnd(cursorDate);
  const daysInMonth = enumerateDates(monthStart, monthEnd);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const list = await repo.listEntriesInRange(monthStart, monthEnd);
      if (mounted) setEntries(list);
    })();
    return () => {
      mounted = false;
    };
  }, [monthStart, monthEnd, repo, editingHabit]);

  const shiftMonth = (delta: number) => {
    const d = parseLocalDate(monthStart);
    d.setMonth(d.getMonth() + delta);
    setCursorDate(getMonthStart(toLocalDate(d)));
  };

  const firstDayDow = parseLocalDate(monthStart).getDay(); // 0=Sun
  const leadingEmpty = (firstDayDow + 6) % 7; // Monday-first grid

  const monthLabel = new Intl.DateTimeFormat('es-ES', {
    month: 'long',
    year: 'numeric',
  }).format(parseLocalDate(monthStart));

  const dayEntries = entries.filter((e) => e.date === selectedDate);
  const activeOrPausedHabits = habits.filter((h) => h.habit.status !== 'archived');

  const getAggregateDayColor = (date: LocalDate): string => {
    const list = entries.filter((e) => e.date === date);
    if (list.some((e) => e.status === 'completed')) return STATUS_DOT_COLOR.completed;
    if (list.some((e) => e.status === 'partial')) return STATUS_DOT_COLOR.partial;
    if (list.some((e) => e.status === 'rest')) return STATUS_DOT_COLOR.rest;
    if (
      activeOrPausedHabits.some(
        (h) =>
          resolveDayStatus({
            habit: h.habit,
            schedule: h.schedule,
            date,
            today,
            entry: list.find((e) => e.habitId === h.habit.id),
          }) === 'missed'
      )
    ) {
      return STATUS_DOT_COLOR.missed;
    }
    return STATUS_DOT_COLOR.unrecorded;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Calendario</h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Mes anterior"
            className="pixel-btn p-1.5 bg-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold capitalize min-w-28 text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Mes siguiente"
            className="pixel-btn p-1.5 bg-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded border border-[#2D2424] bg-[#B9E4CF]" /> Cumplido
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded border border-[#2D2424] bg-[#F9D99A]" /> Parcial
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded border border-[#2D2424] bg-[#F6C8D7]" /> Incumplido
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-3 h-3 rounded border border-[#2D2424] bg-[#D9C8F2]" /> Descanso
        </span>
      </div>

      {/* Monthly Grid */}
      <div className="pixel-card p-3 bg-[#FFFDF8]">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-[#5C4D4D] mb-1">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: leadingEmpty }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {daysInMonth.map((d) => {
            const isSelected = d === selectedDate;
            const bg = getAggregateDayColor(d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`h-10 rounded-lg border-2 text-xs font-bold flex items-center justify-center transition ${
                  isSelected ? 'border-[#2D2424] ring-2 ring-[#2D2424]' : 'border-[#2D2424]/40'
                }`}
                style={{ backgroundColor: bg }}
              >
                {Number(d.slice(8))}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Historical Details & Corrections */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h2 className="text-sm font-extrabold">Historial del {selectedDate}</h2>
        {activeOrPausedHabits.length === 0 ? (
          <p className="text-xs text-[#5C4D4D]">No hay hábitos registrados.</p>
        ) : (
          <div className="space-y-2">
            {activeOrPausedHabits.map((h) => {
              const entry = dayEntries.find((e) => e.habitId === h.habit.id);
              const status = resolveDayStatus({
                habit: h.habit,
                schedule: h.schedule,
                date: selectedDate,
                today,
                entry,
              });
              return (
                <div
                  key={h.habit.id}
                  className="p-2.5 rounded-lg border border-[#2D2424] flex items-start justify-between gap-2"
                  style={{ backgroundColor: STATUS_DOT_COLOR[status] }}
                >
                  <div>
                    <p className="text-xs font-bold">{h.habit.name}</p>
                    <p className="text-[11px] text-[#2D2424]/80">
                      Estado: {status} ({entry?.progressPercent ?? 0}%)
                    </p>
                    {entry?.note && (
                      <p className="text-xs mt-1 italic bg-white/70 px-2 py-1 rounded">
                        “{entry.note}”
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingHabit(h)}
                    className="pixel-btn px-2 py-1 bg-white text-[11px] flex items-center gap-1 shrink-0"
                  >
                    <Edit3 className="w-3 h-3" /> Corregir
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingHabit && (
        <HabitLogModal
          habitDetails={editingHabit}
          date={selectedDate}
          existingEntry={dayEntries.find((e) => e.habitId === editingHabit.habit.id)}
          onClose={() => setEditingHabit(null)}
        />
      )}
    </div>
  );
};
