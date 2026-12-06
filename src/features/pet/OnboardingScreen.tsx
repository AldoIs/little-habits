import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { SpriteRenderer } from '@/components/SpriteRenderer';
import { listPetSpecies } from '@/domain/pets/petEngine';
import type { PetSpeciesId } from '@/domain/pets/types';

export const OnboardingScreen: React.FC = () => {
  const { petService, refreshAll, settings } = useApp();
  const speciesList = listPetSpecies();

  const [selectedSpecies, setSelectedSpecies] = useState<PetSpeciesId>('chinchilla');
  const [petName, setPetName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await petService.createOrSelectPet(selectedSpecies, petName);
      await refreshAll();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#FFF1D6]">
      <form
        onSubmit={handleStart}
        className="pixel-card w-full max-w-md p-5 bg-[#FFFDF8] space-y-5"
      >
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6C8D7] border-2 border-[#2D2424] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Little Habits
          </div>
          <h1 className="text-2xl font-extrabold mt-2">Pequeños pasos, grandes cambios</h1>
          <p className="text-sm text-[#5C4D4D]">
            Elige a tu compañera virtual. Tus hábitos y datos siempre permanecen en tu dispositivo.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {speciesList.map((sp) => {
            const active = selectedSpecies === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSelectedSpecies(sp.id)}
                data-testid={`select-species-${sp.id}`}
                className={`pixel-card-soft p-2 flex flex-col items-center gap-1 transition ${
                  active ? 'pastel-chip ring-2 ring-[#2D2424]' : 'opacity-80'
                }`}
                style={{ backgroundColor: active ? sp.accentColor : '#FFFFFF' }}
              >
                <SpriteRenderer
                  speciesId={sp.id}
                  emotionalState={active ? 'happy' : 'neutral'}
                  animationsEnabled={settings.animationsEnabled}
                  size={64}
                />
                <span className="text-xs font-bold">{sp.name}</span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-center text-[#5C4D4D] bg-[#FFF1D6] p-2.5 rounded-lg border border-[#2D2424]">
          {speciesList.find((s) => s.id === selectedSpecies)?.description}
        </p>

        <div>
          <label className="block text-xs font-bold uppercase mb-1">
            Ponle un nombre a tu mascota
          </label>
          <input
            value={petName}
            onChange={(e) => setPetName(e.target.value)}
            placeholder={`Ej. ${speciesList.find((s) => s.id === selectedSpecies)?.name}`}
            className="w-full px-3 py-2.5 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="pixel-btn w-full py-3 bg-[#B9E4CF] text-sm"
        >
          {saving ? 'Preparando...' : 'Comenzar mi camino'}
        </button>
      </form>
    </div>
  );
};
