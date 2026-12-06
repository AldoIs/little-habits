import React, { useState } from 'react';
import { Award, Heart } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { SpriteRenderer } from '@/components/SpriteRenderer';
import { listPetSpecies } from '@/domain/pets/petEngine';
import {
  PET_MILESTONE_LABELS,
  PET_REWARDS,
  type PetAccessoryId,
  type PetAnimationState,
  type PetRoomThemeId,
} from '@/domain/pets/types';

export const PetScreen: React.FC = () => {
  const { activePet, petEvents, petService, settings, refreshAll } = useApp();
  const speciesList = listPetSpecies();

  const [newName, setNewName] = useState(activePet?.name ?? '');
  const [tapAnim, setTapAnim] = useState<PetAnimationState | null>(null);

  if (!activePet) return null;

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    await petService.renamePet(activePet.id, newName);
    await refreshAll();
  };

  const handleInteract = async () => {
    setTapAnim('interaction');
    await petService.interactWithPet(activePet.id);
    await refreshAll();
    window.setTimeout(() => setTapAnim(null), 900);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Mi Mascota</h1>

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

        <button
          type="button"
          onClick={handleInteract}
          className="pixel-btn px-4 py-2 bg-[#F6C8D7] text-xs flex items-center gap-1.5"
        >
          <Heart className="w-4 h-4" /> Acariciar
        </button>

        <form onSubmit={handleRename} className="flex gap-2 w-full max-w-xs pt-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nuevo nombre"
            className="flex-1 px-2.5 py-1.5 border-2 border-[#2D2424] rounded-lg bg-white text-xs"
          />
          <button type="submit" className="pixel-btn px-3 py-1.5 bg-[#B9E4CF] text-xs">
            Renombrar
          </button>
        </form>
      </div>

      {/* Species Selector */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2">
        <h3 className="text-sm font-extrabold">Cambiar especie</h3>
        <div className="grid grid-cols-3 gap-2">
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
                  !unlocked ? 'opacity-50 bg-gray-100' : isEquipped ? 'ring-2 ring-[#2D2424]' : ''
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
    </div>
  );
};
