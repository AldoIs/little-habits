import React, { useEffect, useState } from 'react';
import { Check, Coffee, Plus, Sparkles, Utensils } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import type { HabitWithDetails } from '@/application/ports/repositories';
import { HabitFormModal } from '@/components/HabitFormModal';
import { HabitLogModal } from '@/components/HabitLogModal';
import { SpriteRenderer } from '@/components/SpriteRenderer';
import { UpdateBanner } from '@/components/UpdateBanner';
import type { PetAnimationState, PetEmotionalState } from '@/domain/pets/types';
import { evaluateScheduleForDate } from '@/domain/schedules/scheduleEngine';
import { addDays, formatReadableDate, toLocalDate } from '@/domain/shared/date';
import { resolveDayStatus } from '@/domain/tracking/completionEngine';
import { t } from '@/shared/i18n/translations';

const EMOTION_LABELS: Record<PetEmotionalState, string> = {
  happy: 'Feliz y motivada',
  neutral: 'Tranquila',
  curious: 'Curiosa por tu día',
  sleepy: 'Descansando',
  sad: 'Te extraña un poquito',
};

export const DashboardScreen: React.FC = () => {
  const {
    habits,
    todayEntries,
    activePet,
    petService,
    settings,
    recordHabit,
    repo,
    refreshAll,
  } = useApp();

  const today = toLocalDate();
  const [tapAnim, setTapAnim] = useState<PetAnimationState | null>(null);
  const [reactionEffect, setReactionEffect] = useState<'heart' | 'snack' | null>(null);
  const [petSpeech, setPetSpeech] = useState<string>('');
  const [logTarget, setLogTarget] = useState<HabitWithDetails | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [weeklyDoneCount, setWeeklyDoneCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const weekEntries = await repo.listEntriesInRange(addDays(today, -6), today);
      if (mounted) {
        setWeeklyDoneCount(
          weekEntries.filter((e) => e.status === 'completed' || e.status === 'partial').length
        );
      }
    })();
    return () => {
      mounted = false;
    };
  }, [repo, today, todayEntries]);

  const activeHabits = habits.filter((h) => h.habit.status === 'active');

  const todayScheduled = activeHabits.filter((h) => {
    const info = evaluateScheduleForDate(h.habit, h.schedule, today);
    return info.isWithinActiveRange;
  });

  const handlePetTap = async () => {
    if (!activePet) return;
    setTapAnim('interaction');
    setReactionEffect('heart');
    const event = await petService.interactWithPet(activePet.id);
    setPetSpeech(event.message);
    await refreshAll();
    window.setTimeout(() => {
      setTapAnim(null);
      setReactionEffect(null);
    }, 1050);
  };

  const handleQuickBoolean = async (h: HabitWithDetails) => {
    const existing = todayEntries.find((e) => e.habitId === h.habit.id);
    const nextVal = !(existing?.status === 'completed');
    await recordHabit({
      habitId: h.habit.id,
      date: today,
      booleanValue: nextVal,
    });
    if (nextVal) {
      setTapAnim('celebrate');
      window.setTimeout(() => setTapAnim(null), 900);
    }
  };

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t(settings.language, 'morning')
      : hour < 19
        ? t(settings.language, 'afternoon')
        : t(settings.language, 'evening');

  return (
    <div className="space-y-4">
      <UpdateBanner />

      {/* Header & Date */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold">{greeting}</h1>
          <p className="text-xs text-[#5C4D4D] capitalize">
            {formatReadableDate(today)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="pixel-btn px-3 py-2 bg-[#F9D99A] text-xs flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> {t(settings.language, 'newHabitBtn')}
        </button>
      </div>

      {/* Pet Card */}
      {activePet && (
        <div className="pixel-card p-4 bg-[#FFFDF8] flex items-center gap-4">
          <div
            className="shrink-0 p-2 rounded-xl border-2 border-[#2D2424]"
            style={{
              backgroundColor:
                activePet.equippedRoomTheme === 'mint_garden'
                  ? '#B9E4CF'
                  : activePet.equippedRoomTheme === 'starry_lavender'
                    ? '#D9C8F2'
                    : '#FFF1D6',
            }}
          >
            <SpriteRenderer
              speciesId={activePet.speciesId}
              emotionalState={activePet.emotionalState}
              overrideAnimation={tapAnim}
              reactionEffect={reactionEffect}
              accessory={activePet.equippedAccessory}
              animationsEnabled={settings.animationsEnabled}
              size={84}
              onClick={handlePetTap}
              ariaLabel={`Tocar a ${activePet.name}`}
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold truncate">{activePet.name}</h2>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#F6C8D7] border border-[#2D2424]">
                {EMOTION_LABELS[activePet.emotionalState]}
              </span>
            </div>
            <p className="text-xs text-[#5C4D4D] mt-1">
              {petSpeech || 'Toca a tu mascota para saludarla. Cada paso cuenta.'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#B9E4CF] border border-[#2D2424]">
                <Sparkles className="w-3 h-3" /> {weeklyDoneCount} esta semana
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F9D99A] border border-[#2D2424]">
                <Utensils className="w-3 h-3" /> {activePet.foodPieces ?? 0} comida
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Today's Habits */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-[#5C4D4D]">
          {t(settings.language, 'todaysHabits')} ({todayScheduled.length})
        </h2>

        {todayScheduled.length === 0 ? (
          <div className="pixel-card p-6 text-center space-y-2 bg-[#FFFDF8]">
            <p className="text-sm font-semibold">Aún no tienes hábitos activos para hoy.</p>
            <p className="text-xs text-[#5C4D4D]">
              Crea tu primer hábito o activa el modo demo en Ajustes.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="pixel-btn mt-2 px-4 py-2 bg-[#B9E4CF] text-xs"
            >
              Crear primer hábito
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {todayScheduled.map((h) => {
              const entry = todayEntries.find((e) => e.habitId === h.habit.id);
              const status = resolveDayStatus({
                habit: h.habit,
                schedule: h.schedule,
                date: today,
                today,
                entry,
              });
              const isCompleted = status === 'completed';
              const isPartial = status === 'partial';
              const isRest = status === 'rest';

              return (
                <div
                  key={h.habit.id}
                  data-testid={`dashboard-habit-${h.habit.id}`}
                  className="pixel-card-soft p-3 flex items-center justify-between gap-3 bg-[#FFFDF8]"
                >
                  <div
                    className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                    onClick={() => setLogTarget(h)}
                  >
                    <div
                      className="w-3 h-10 rounded-full border border-[#2D2424] shrink-0"
                      style={{ backgroundColor: h.habit.color }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{h.habit.name}</p>
                      <p className="text-xs text-[#5C4D4D]">
                        {isRest
                          ? 'Día de descanso'
                          : isCompleted
                            ? 'Objetivo alcanzado (100%)'
                            : isPartial
                              ? `Avance parcial (${entry?.progressPercent ?? 0}%)`
                              : h.habit.trackingType === 'boolean'
                                ? 'Pendiente hoy'
                                : h.metrics.map((m) => `${m.name}: ${m.targetValue ?? '-'} ${m.unit}`).join(' · ')}
                      </p>
                    </div>
                  </div>

                  {isRest ? (
                    <span className="px-2.5 py-1.5 rounded-lg bg-[#D9C8F2] border-2 border-[#2D2424] text-xs font-bold flex items-center gap-1">
                      <Coffee className="w-3.5 h-3.5" /> Descanso
                    </span>
                  ) : h.habit.trackingType === 'boolean' ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setLogTarget(h)}
                        className="px-2.5 py-1.5 text-xs border-2 border-[#2D2424] rounded-lg bg-white"
                      >
                        Nota
                      </button>
                      <button
                        type="button"
                        aria-label={`Marcar ${h.habit.name}`}
                        onClick={() => handleQuickBoolean(h)}
                        className={`pixel-btn w-10 h-10 flex items-center justify-center ${
                          isCompleted ? 'bg-[#B9E4CF]' : 'bg-white'
                        }`}
                      >
                        <Check className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLogTarget(h)}
                      className={`pixel-btn px-3 py-2 text-xs ${
                        isCompleted
                          ? 'bg-[#B9E4CF]'
                          : isPartial
                            ? 'bg-[#F9D99A]'
                            : 'bg-[#BFD8F5]'
                      }`}
                    >
                      {isCompleted || isPartial ? 'Editar' : 'Registrar'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {logTarget && (
        <HabitLogModal
          habitDetails={logTarget}
          date={today}
          existingEntry={todayEntries.find((e) => e.habitId === logTarget.habit.id)}
          onClose={() => setLogTarget(null)}
        />
      )}

      {showCreateModal && <HabitFormModal onClose={() => setShowCreateModal(false)} />}
    </div>
  );
};
