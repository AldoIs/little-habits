import {
  evaluatePetEmotionalState,
  evaluateUnlockedMilestones,
  getPetSpecies,
} from '@/domain/pets/petEngine';
import type { Pet, PetAccessoryId, PetEvent, PetRoomThemeId, PetSpeciesId } from '@/domain/pets/types';
import { addDays, diffDays, toLocalDate } from '@/domain/shared/date';
import type { DataRepository } from '../ports/repositories';

export class PetService {
  constructor(private readonly repo: DataRepository) {}

  async getActivePet(): Promise<Pet | undefined> {
    const settings = await this.repo.getSettings();
    if (settings.selectedPetId) {
      const found = await this.repo.getPet(settings.selectedPetId);
      if (found) return found;
    }
    const all = await this.repo.listPets();
    return all[0];
  }

  async createOrSelectPet(speciesId: PetSpeciesId, name: string): Promise<Pet> {
    const cleanName = name.trim() || getPetSpecies(speciesId).name;
    const now = new Date().toISOString();
    const pet: Pet = {
      id: crypto.randomUUID(),
      speciesId,
      name: cleanName,
      emotionalState: 'happy',
      unlockedMilestones: [],
      totalCompletedHabits: 0,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.savePet(pet);

    const settings = await this.repo.getSettings();
    await this.repo.saveSettings({
      ...settings,
      selectedPetId: pet.id,
      defaultSpecies: speciesId,
      onboardingCompleted: true,
      updatedAt: now,
    });

    await this.repo.addPetEvent({
      id: crypto.randomUUID(),
      petId: pet.id,
      type: 'species_changed',
      message: `¡${cleanName} (${getPetSpecies(speciesId).name}) se unió a tu camino!`,
      createdAt: now,
    });

    return pet;
  }

  async renamePet(petId: string, newName: string): Promise<Pet> {
    const pet = await this.repo.getPet(petId);
    if (!pet) throw new Error('Mascota no encontrada.');
    const updated: Pet = {
      ...pet,
      name: newName.trim() || pet.name,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.savePet(updated);
    return updated;
  }

  async setPetCosmetics(
    petId: string,
    cosmetics: { accessory?: PetAccessoryId; roomTheme?: PetRoomThemeId }
  ): Promise<Pet> {
    const pet = await this.repo.getPet(petId);
    if (!pet) throw new Error('Mascota no encontrada.');
    const updated: Pet = {
      ...pet,
      equippedAccessory: cosmetics.accessory ?? pet.equippedAccessory,
      equippedRoomTheme: cosmetics.roomTheme ?? pet.equippedRoomTheme,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.savePet(updated);
    return updated;
  }

  async changeSpecies(petId: string, speciesId: PetSpeciesId): Promise<Pet> {
    const pet = await this.repo.getPet(petId);
    if (!pet) throw new Error('Mascota no encontrada.');
    const now = new Date().toISOString();
    const updated: Pet = {
      ...pet,
      speciesId,
      updatedAt: now,
    };
    await this.repo.savePet(updated);
    await this.repo.addPetEvent({
      id: crypto.randomUUID(),
      petId: pet.id,
      type: 'species_changed',
      message: `${pet.name} ahora es ${getPetSpecies(speciesId).name}.`,
      createdAt: now,
    });
    return updated;
  }

  async interactWithPet(petId: string): Promise<PetEvent> {
    const pet = await this.repo.getPet(petId);
    if (!pet) throw new Error('Mascota no encontrada.');
    const messages = [
      `${pet.name} te saluda con alegría.`,
      `${pet.name} se siente acompañado contigo.`,
      `¡${pet.name} celebra cada pequeño paso!`,
    ];
    const event: PetEvent = {
      id: crypto.randomUUID(),
      petId,
      type: 'pet_interacted',
      message: messages[Math.floor(Math.random() * messages.length)],
      createdAt: new Date().toISOString(),
    };
    await this.repo.addPetEvent(event);
    return event;
  }

  async syncPetWithProgress(petId: string, triggerStatus?: 'completed' | 'partial' | 'rest'): Promise<Pet> {
    const pet = await this.repo.getPet(petId);
    if (!pet) throw new Error('Mascota no encontrada.');

    const today = toLocalDate();
    const weekAgo = addDays(today, -6);
    const [recentEntries, allHabits, schedules] = await Promise.all([
      this.repo.listEntriesInRange(weekAgo, today),
      this.repo.listHabits(),
      this.repo.listSchedules(),
    ]);

    const activeHabits = allHabits.filter((h) => h.status === 'active');
    const completedRecent = recentEntries.filter((e) => e.status === 'completed').length;
    const partialRecent = recentEntries.filter((e) => e.status === 'partial').length;
    const recentDenominator = Math.max(1, activeHabits.length * 7);
    const recentCompletionRate = Math.min(
      100,
      Math.round(((completedRecent + partialRecent * 0.5) / recentDenominator) * 100)
    );

    const allDates = recentEntries.map((e) => e.date).sort();
    const lastRecordDate = allDates[allDates.length - 1];
    const daysSinceLastRecord = lastRecordDate ? diffDays(lastRecordDate, today) : 7;

    const hasRestToday = recentEntries.some((e) => e.date === today && e.status === 'rest') ||
      schedules.some((s) => s.restDaysOfWeek?.includes(new Date().getDay()));

    const hour = new Date().getHours();
    const isNightTime = hour >= 22 || hour < 6;

    const distinctDays = new Set(
      recentEntries.filter((e) => e.status === 'completed' || e.status === 'partial').map((e) => e.date)
    ).size;

    const prevCompletedCount = pet.totalCompletedHabits;
    const totalCompleted =
      triggerStatus === 'completed' ? prevCompletedCount + 1 : prevCompletedCount;

    const justRecoveredFromPause =
      Boolean(triggerStatus) && daysSinceLastRecord >= 3;

    const emotionalState = evaluatePetEmotionalState({
      recentCompletionRate,
      daysSinceLastRecord,
      hasRestToday,
      isNightTime,
      justRecoveredFromPause,
    });

    const daysSinceCreated = Math.max(
      0,
      diffDays(toLocalDate(new Date(pet.createdAt)), today)
    );

    const unlockedMilestones = evaluateUnlockedMilestones({
      existing: pet.unlockedMilestones,
      distinctActiveDays: Math.max(distinctDays, triggerStatus ? 1 : 0),
      totalCompleted,
      daysSinceCreated,
      recoveredFromPause: justRecoveredFromPause,
    });

    const now = new Date().toISOString();
    const updated: Pet = {
      ...pet,
      emotionalState,
      unlockedMilestones,
      totalCompletedHabits: totalCompleted,
      updatedAt: now,
    };
    await this.repo.savePet(updated);

    if (triggerStatus === 'completed') {
      await this.repo.addPetEvent({
        id: crypto.randomUUID(),
        petId,
        type: 'habit_completed',
        message: `¡${pet.name} celebra que completaste tu hábito!`,
        createdAt: now,
      });
    } else if (triggerStatus === 'partial') {
      await this.repo.addPetEvent({
        id: crypto.randomUUID(),
        petId,
        type: 'habit_partial',
        message: `${pet.name} valora tu avance parcial de hoy.`,
        createdAt: now,
      });
    } else if (triggerStatus === 'rest') {
      await this.repo.addPetEvent({
        id: crypto.randomUUID(),
        petId,
        type: 'rest_day',
        message: `${pet.name} descansa tranquilo contigo hoy.`,
        createdAt: now,
      });
    }

    return updated;
  }
}
