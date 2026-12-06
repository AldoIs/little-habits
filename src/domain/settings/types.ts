import type { PetSpeciesId } from '../pets/types';

export interface AppSettings {
  id: 'app-settings';
  installedVersion: string;
  postponedUpdateVersion?: string;
  animationsEnabled: boolean;
  selectedPetId?: string;
  onboardingCompleted: boolean;
  defaultSpecies: PetSpeciesId;
  persistentStorageRequested: boolean;
  demoModeEnabled: boolean;
  updatedAt: string;
}

export const DEFAULT_APP_SETTINGS: Omit<AppSettings, 'installedVersion' | 'updatedAt'> = {
  id: 'app-settings',
  animationsEnabled: true,
  onboardingCompleted: false,
  defaultSpecies: 'chinchilla',
  persistentStorageRequested: false,
  demoModeEnabled: false,
};
