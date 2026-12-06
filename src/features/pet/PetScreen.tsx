import React, { useState } from 'react';
import { Award, Edit2, Heart, Utensils, X } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { SpriteRenderer } from '@/components/SpriteRenderer';
import { listPetSpecies } from '@/domain/pets/petEngine';
import {
  PET_MILESTONE_LABELS,
  PET_REWARDS,
  PET_SNACKS,
  type PetAccessoryId,
  type PetAnimationState,
  type PetRoomThemeId,
  type PetSnackId,
} from '@/domain/pets/types';
import { t } from '@/shared/i18n/translations';

export const PetScreen: React.FC = () => {
  const { activePet, petEvents, petService, settings, refreshAll } = useApp();
  const speciesList = listPetSpecies();

  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState(activePet?.name ?? '');
  const [selectedSnack, setSelectedSnack] = useState<PetSnackId>('berry');
  const [tapAnim, setTapAnim] = useState<PetAnimationState | null>(null);
  const [reactionEffect, setReactionEffect] = useState<'heart' | 'snack' | null>(null);
  const [feedback, setFeedback] = useState('');

  if (!activePet) return null;

  const foodPieces = activePet.foodPieces ?? 0;

  const handleInteract = async () => {
    setFeedback('');
    setTapAnim('interaction');
    setReactionEffect('heart');
    const ev = await petService.interactWithPet(activePet.id);
    setFeedback(ev.message);
    await refreshAll();
    window.setTimeout(() => {
      setTapAnim(null);
      setReactionEffect(null);
    }, 1050);
  };

  const handleFeed = async () => {
    setFeedback('');
    try {
      const { event, isFavorite } = await petService.feedPet(activePet.id, selectedSnack);
      setTapAnim(isFavorite ? 'celebrate' : 'happy');
      setReactionEffect('snack');
      setFeedback(event.message);
      await refreshAll();
      window.setTimeout(() => {
        setTapAnim(null);
        setReactionEffect(null);
      }, 1200);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No se pudo alimentar.');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    await petService.renamePet(activePet.id, editName);
    await refreshAll();
    setShowEditModal(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Mi Mascota</h1>
        <button
          type="button"
          onClick={() => {
            setEditName(activePet.name);
            setShowEditModal(true);
          }}
          className="pixel-btn px-3 py-1.5 bg-[#BFD8F5] text-xs flex items-center gap-1"
        >
          <Edit2 className="w-3.5 h-3.5" /> Editar
        </button>
      </div>

      {/* Interactive Pet Stage */}
      <div className="pixel-card p-5 bg-[#FFFDF8] flex flex-col items-center text-center space-y-3">
        <div
          className="p-4 rounded-2xl border-2 border-[#2D2424]"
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
            size={120}
            onClick={handleInteract}
          />
        </div>

        <div>
          <h2 className="text-lg font-extrabold">{activePet.name}</h2>
          <p className="text-xs text-[#5C4D4D]">
            Estado: <strong>{activePet.emotionalState}</strong> · Actividades completadas:{' '}
            <strong>{activePet.totalCompletedHabits}</strong>
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-lg border-2 border-[#2D2424] bg-[#F9D99A] text-xs font-bold flex items-center gap-1.5">
          <Utensils className="w-3.5 h-3.5" /> {t(settings.language, 'petFoodLabel')}: {foodPieces}
        </div>

        {/* Snack Selector */}
        <div className="grid grid-cols-4 gap-1.5 w-full max-w-xs">
          {PET_SNACKS.map((snack) => (
            <button
              key={snack.id}
              type="button"
              onClick={() => setSelectedSnack(snack.id)}
              className={`pixel-btn pastel-chip px-1.5 py-1.5 text-[10px] leading-tight ${
                selectedSnack === snack.id ? 'ring-2 ring-[#2D2424]' : 'opacity-85'
              }`}
              style={{ backgroundColor: snack.color }}
            >
              {settings.language === 'en' ? snack.nameEn : snack.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={handleInteract}
            className="pixel-btn px-4 py-2 bg-[#F6C8D7] text-xs flex items-center gap-1.5"
          >
            <Heart className="w-4 h-4" /> {t(settings.language, 'petPetBtn')}
          </button>
          <button
            type="button"
            onClick={handleFeed}
            className={`pixel-btn px-4 py-2 text-xs flex items-center gap-1.5 ${
              foodPieces > 0 ? 'bg-[#B9E4CF]' : 'bg-gray-100 opacity-75'
            }`}
          >
            <Utensils className="w-4 h-4" /> {t(settings.language, 'petFeedBtn')}
          </button>
        </div>

        <p className="text-[11px] text-[#5C4D4D]">
          {feedback || 'Ganas +2 piezas al completar un hábito y +1 por avance parcial o descanso.'}
        </p>
      </div>

      {/* Visual Rewards (Accessories & Room Themes) */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h3 className="text-sm font-extrabold">Recompensas visuales</h3>
        <div className="grid grid-cols-2 gap-2">
          {PET_REWARDS.map((item) => {
            const unlocked =
              !item.requiredMilestone ||
              activePet.unlockedMilestones.includes(item.requiredMilestone);
            const isEquipped =
              item.kind === 'accessory'
                ? (activePet.equippedAccessory ?? 'none') === item.id
                : (activePet.equippedRoomTheme ?? 'cream') === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={!unlocked}
                onClick={async () => {
                  await petService.setPetCosmetics(
                    activePet.id,
                    item.kind === 'accessory'
                      ? { accessory: item.id as PetAccessoryId }
                      : { roomTheme: item.id as PetRoomThemeId }
                  );
                  await refreshAll();
                }}
                className={`pixel-btn p-2 text-left text-xs ${
                  !unlocked
                    ? 'opacity-65 bg-gray-100'
                    : isEquipped
                      ? 'pastel-chip ring-2 ring-[#38BDF8]'
                      : 'pastel-chip'
                }`}
                style={unlocked ? { backgroundColor: item.previewColor } : undefined}
              >
                <p className="font-bold">{item.name}</p>
                <p className="text-[10px] text-[#5C4D4D]">
                  {unlocked
                    ? isEquipped
                      ? 'Equipado'
                      : item.kind === 'accessory'
                        ? 'Accesorio'
                        : 'Habitación'
                    : `Requiere: ${PET_MILESTONE_LABELS[item.requiredMilestone!].title}`}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Milestones */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h3 className="text-sm font-extrabold flex items-center gap-1.5">
          <Award className="w-4 h-4" /> Hitos ({activePet.unlockedMilestones.length}/6)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(PET_MILESTONE_LABELS).map(([id, info]) => {
            const unlocked = activePet.unlockedMilestones.includes(id as never);
            return (
              <div
                key={id}
                className={`p-2 rounded-lg border border-[#2D2424] text-xs ${
                  unlocked ? 'bg-[#B9E4CF]' : 'bg-gray-100 opacity-60'
                }`}
              >
                <p className="font-bold">{info.title}</p>
                <p className="text-[11px]">{info.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Pet Events */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h3 className="text-sm font-extrabold">Bitácora reciente</h3>
        {petEvents.length === 0 ? (
          <p className="text-xs text-[#5C4D4D]">Sin eventos aún.</p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {petEvents.map((ev) => (
              <li
                key={ev.id}
                className="p-2 rounded border border-[#2D2424]/40 bg-[#FFF1D6]/50"
              >
                {ev.message}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Edit Pet Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-3">
          <div className="pixel-card w-full max-w-md p-4 bg-[#FFFDF8] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold">Editar mascota</h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg border border-[#2D2424] bg-[#FFF1D6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Nombre</label>
                <div className="flex gap-2">
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nombre de tu mascota"
                    className="flex-1 px-3 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
                  />
                  <button type="submit" className="pixel-btn px-4 py-2 bg-[#B9E4CF] text-xs">
                    Guardar
                  </button>
                </div>
              </div>
            </form>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase">Cambiar especie</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {speciesList.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={async () => {
                      await petService.changeSpecies(activePet.id, sp.id);
                      await refreshAll();
                    }}
                    className={`pixel-btn p-2 flex flex-col items-center gap-1 text-xs ${
                      activePet.speciesId === sp.id ? 'bg-[#F9D99A]' : 'bg-white'
                    }`}
                  >
                    <SpriteRenderer
                      speciesId={sp.id}
                      animationsEnabled={settings.animationsEnabled}
                      size={48}
                    />
                    <span>{sp.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
