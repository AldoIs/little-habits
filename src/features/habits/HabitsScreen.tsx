import React, { useState } from 'react';
import { Archive, Edit2, Pause, Play, Plus } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import type { HabitWithDetails } from '@/application/ports/repositories';
import { HabitFormModal } from '@/components/HabitFormModal';
import type { HabitStatus } from '@/domain/habits/types';

export const HabitsScreen: React.FC = () => {
  const { habits, categories, habitService, refreshAll } = useApp();
  const [filter, setFilter] = useState<HabitStatus>('active');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<HabitWithDetails | undefined>(undefined);

  const filtered = habits.filter((h) => h.habit.status === filter);

  const handleStatusChange = async (habitId: string, status: HabitStatus) => {
    await habitService.setHabitStatus(habitId, status);
    await refreshAll();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Mis Hábitos</h1>
        <button
          type="button"
          onClick={() => {
            setEditing(undefined);
            setShowForm(true);
          }}
          className="pixel-btn px-3 py-2 bg-[#B9E4CF] text-xs flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> Nuevo hábito
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ['active', 'Activos'],
            ['paused', 'Pausados'],
            ['archived', 'Archivados'],
          ] as const
        ).map(([status, label]) => (
          <button
            key={status}
            type="button"
            onClick={() => setFilter(status)}
            className={`pixel-btn py-2 text-xs ${
              filter === status ? 'bg-[#F9D99A]' : 'bg-white'
            }`}
          >
            {label} ({habits.filter((h) => h.habit.status === status).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="pixel-card p-6 text-center text-sm text-[#5C4D4D]">
          No hay hábitos en esta sección.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((h) => {
            const cat = categories.find((c) => c.id === h.habit.categoryId);
            return (
              <div key={h.habit.id} className="pixel-card-soft p-3 bg-[#FFFDF8] space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-4 h-4 rounded border border-[#2D2424]"
                      style={{ backgroundColor: h.habit.color }}
                    />
                    <div>
                      <h3 className="text-sm font-bold">{h.habit.name}</h3>
                      <p className="text-xs text-[#5C4D4D]">
                        {cat?.name ?? 'Personal'} · {h.habit.trackingType} · {h.schedule.type}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Editar ${h.habit.name}`}
                      onClick={() => {
                        setEditing(h);
                        setShowForm(true);
                      }}
                      className="p-1.5 rounded border border-[#2D2424] bg-white"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {h.habit.status === 'active' ? (
                      <button
                        type="button"
                        aria-label={`Pausar ${h.habit.name}`}
                        onClick={() => handleStatusChange(h.habit.id, 'paused')}
                        className="p-1.5 rounded border border-[#2D2424] bg-[#F9D99A]"
                      >
                        <Pause className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Reactivar ${h.habit.name}`}
                        onClick={() => handleStatusChange(h.habit.id, 'active')}
                        className="p-1.5 rounded border border-[#2D2424] bg-[#B9E4CF]"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {h.habit.status !== 'archived' && (
                      <button
                        type="button"
                        aria-label={`Archivar ${h.habit.name}`}
                        onClick={() => handleStatusChange(h.habit.id, 'archived')}
                        className="p-1.5 rounded border border-[#2D2424] bg-[#D9C8F2]"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {h.habit.description && (
                  <p className="text-xs text-[#5C4D4D]">{h.habit.description}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <HabitFormModal
          editing={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
};
