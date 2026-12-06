import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, Search } from 'lucide-react';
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
import { t } from '@/shared/i18n/translations';

const STATUS_DOT_COLOR: Record<CompletionStatus, string> = {
  completed: '#B9E4CF',
  partial: '#F9D99A',
  missed: '#F6C8D7',
  rest: '#D9C8F2',
  skipped: '#E5E7EB',
  unrecorded: '#FFFFFF',
};

const MIDNIGHT_STATUS_COLOR: Record<CompletionStatus, { bg: string; text: string }> = {
  completed: { bg: '#1D4ED8', text: '#F8FAFC' },
  partial: { bg: '#0E7490', text: '#F8FAFC' },
  missed: { bg: '#9D174D', text: '#F8FAFC' },
  rest: { bg: '#6D28D9', text: '#F8FAFC' },
  skipped: { bg: '#334155', text: '#F8FAFC' },
  unrecorded: { bg: '#0F172A', text: '#E2E8F0' },
};

export const CalendarScreen: React.FC = () => {
  const { habits, repo, settings } = useApp();
  const today = toLocalDate();
  const [subTab, setSubTab] = useState<'calendar' | 'notes'>('calendar');
  const [cursorDate, setCursorDate] = useState<LocalDate>(getMonthStart(today));
  const [selectedDate, setSelectedDate] = useState<LocalDate>(today);
  const [entries, setEntries] = useState<HabitEntry[]>([]);
  const [allNotesEntries, setAllNotesEntries] = useState<HabitEntry[]>([]);
  const [noteQuery, setNoteQuery] = useState('');
  const [noteHabitFilter, setNoteHabitFilter] = useState('all');
  const [editingHabit, setEditingHabit] = useState<HabitWithDetails | null>(null);
  const [editingDate, setEditingDate] = useState<LocalDate>(today);

  const monthStart = getMonthStart(cursorDate);
  const monthEnd = getMonthEnd(cursorDate);
  const daysInMonth = enumerateDates(monthStart, monthEnd);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [monthList, fullList] = await Promise.all([
        repo.listEntriesInRange(monthStart, monthEnd),
        repo.listEntriesInRange('1970-01-01', '2999-12-31'),
      ]);
      if (mounted) {
        setEntries(monthList);
        setAllNotesEntries(
          fullList
            .filter((e) => Boolean(e.note && e.note.trim()))
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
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

  const firstDayDow = parseLocalDate(monthStart).getDay();
  const leadingEmpty = (firstDayDow + 6) % 7;

  const monthLabel = new Intl.DateTimeFormat(
    settings.language === 'en' ? 'en-US' : 'es-ES',
    {
      month: 'long',
      year: 'numeric',
    }
  ).format(parseLocalDate(monthStart));

  const dayEntries = entries.filter((e) => e.date === selectedDate);
  const activeOrPausedHabits = habits.filter((h) => h.habit.status !== 'archived');

  const isMidnight = settings.theme === 'midnight';
  const getStatusStyle = (status: CompletionStatus) =>
    isMidnight
      ? { backgroundColor: MIDNIGHT_STATUS_COLOR[status].bg, color: MIDNIGHT_STATUS_COLOR[status].text }
      : { backgroundColor: STATUS_DOT_COLOR[status], color: '#2D2424' };

  const getAggregateDayStyle = (date: LocalDate) => {
    const list = entries.filter((e) => e.date === date);
    if (list.some((e) => e.status === 'completed')) return getStatusStyle('completed');
    if (list.some((e) => e.status === 'partial')) return getStatusStyle('partial');
    if (list.some((e) => e.status === 'rest')) return getStatusStyle('rest');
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
      return getStatusStyle('missed');
    }
    return getStatusStyle('unrecorded');
  };

  const filteredNotes = allNotesEntries.filter((e) => {
    if (noteHabitFilter !== 'all' && e.habitId !== noteHabitFilter) return false;
    if (!noteQuery.trim()) return true;
    const q = noteQuery.toLowerCase();
    const hName = habits.find((h) => h.habit.id === e.habitId)?.habit.name.toLowerCase() ?? '';
    return (e.note ?? '').toLowerCase().includes(q) || hName.includes(q) || e.date.includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">
          {subTab === 'calendar'
            ? t(settings.language, 'calendarTab')
            : t(settings.language, 'notesTab')}
        </h1>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('calendar')}
            className={`pixel-btn px-3 py-1.5 text-xs ${
              subTab === 'calendar' ? 'bg-[#F9D99A]' : 'bg-white'
            }`}
          >
            {t(settings.language, 'calendarTab')}
          </button>
          <button
            type="button"
            onClick={() => setSubTab('notes')}
            className={`pixel-btn px-3 py-1.5 text-xs ${
              subTab === 'notes' ? 'bg-[#BFD8F5]' : 'bg-white'
            }`}
          >
            {t(settings.language, 'notesTab')} ({allNotesEntries.length})
          </button>
        </div>
      </div>

      {subTab === 'notes' ? (
        <div className="space-y-3">
          <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-2.5 top-2.5 text-[#5C4D4D]" />
              <input
                value={noteQuery}
                onChange={(e) => setNoteQuery(e.target.value)}
                placeholder={t(settings.language, 'notesSearchPlaceholder')}
                className="w-full pl-8 pr-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-xs"
              />
            </div>
            <select
              value={noteHabitFilter}
              onChange={(e) => setNoteHabitFilter(e.target.value)}
              className="w-full px-2 py-1.5 border-2 border-[#2D2424] rounded-lg bg-white text-xs"
            >
              <option value="all">Todos los hábitos</option>
              {habits.map((h) => (
                <option key={h.habit.id} value={h.habit.id}>
                  {h.habit.name}
                </option>
              ))}
            </select>
          </div>

          {filteredNotes.length === 0 ? (
            <div className="pixel-card p-6 text-center text-xs text-[#5C4D4D] bg-[#FFFDF8]">
              {t(settings.language, 'notesEmpty')}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredNotes.map((entry) => {
                const h = habits.find((item) => item.habit.id === entry.habitId);
                return (
                  <div key={entry.id} className="pixel-card-soft p-3 bg-[#FFFDF8] space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold">
                        {h?.habit.name ?? 'Hábito'} · {entry.date}
                      </span>
                      {h && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDate(entry.date);
                            setEditingHabit(h);
                          }}
                          className="pixel-btn px-2 py-1 bg-white text-[11px] flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" /> Editar
                        </button>
                      )}
                    </div>
                    <p className="text-xs italic text-[#5C4D4D]">“{entry.note}”</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-end gap-1.5">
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

          {/* Legend */}
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1">
              <span
                className="w-3 h-3 rounded border border-[#2D2424]"
                style={{ backgroundColor: getStatusStyle('completed').backgroundColor }}
              />{' '}
              Cumplido
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-3 h-3 rounded border border-[#2D2424]"
                style={{ backgroundColor: getStatusStyle('partial').backgroundColor }}
              />{' '}
              Parcial
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-3 h-3 rounded border border-[#2D2424]"
                style={{ backgroundColor: getStatusStyle('missed').backgroundColor }}
              />{' '}
              Incumplido
            </span>
            <span className="inline-flex items-center gap-1">
              <span
                className="w-3 h-3 rounded border border-[#2D2424]"
                style={{ backgroundColor: getStatusStyle('rest').backgroundColor }}
              />{' '}
              Descanso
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
                const cellStyle = getAggregateDayStyle(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`h-10 rounded-lg border-2 text-xs font-bold flex items-center justify-center transition ${
                      isSelected
                        ? isMidnight
                          ? 'border-[#F8FAFC] ring-2 ring-[#38BDF8]'
                          : 'border-[#2D2424] ring-2 ring-[#2D2424]'
                        : isMidnight
                          ? 'border-[#6366F1]/50'
                          : 'border-[#2D2424]/40'
                    }`}
                    style={cellStyle}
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
                      style={getStatusStyle(status)}
                    >
                      <div>
                        <p className="text-xs font-bold">{h.habit.name}</p>
                        <p className="text-[11px] opacity-85">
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
                        onClick={() => {
                          setEditingDate(selectedDate);
                          setEditingHabit(h);
                        }}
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
        </>
      )}

      {editingHabit && (
        <HabitLogModal
          habitDetails={editingHabit}
          date={editingDate}
          existingEntry={(subTab === 'notes' ? allNotesEntries : dayEntries).find(
            (e) => e.habitId === editingHabit.habit.id && e.date === editingDate
          )}
          onClose={() => setEditingHabit(null)}
        />
      )}
    </div>
  );
};
