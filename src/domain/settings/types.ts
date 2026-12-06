import type { PetSpeciesId } from '../pets/types';

export type AppThemeId = 'pastel' | 'midnight';
export type AppLanguage = 'es' | 'en';

export interface AppSettings {
  id: 'app-settings';
  installedVersion: string;
  postponedUpdateVersion?: string;
  animationsEnabled: boolean;
  theme: AppThemeId;
  language: AppLanguage;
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
  theme: 'pastel',
  language: 'es',
  onboardingCompleted: false,
  defaultSpecies: 'chinchilla',
  persistentStorageRequested: false,
  demoModeEnabled: false,
};
