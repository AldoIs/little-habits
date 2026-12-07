import type {
  PetAnimationState,
  PetEmotionalState,
  PetMilestoneId,
  PetSpeciesConfig,
  PetSpeciesId,
} from './types';

const DEFAULT_ANIMATIONS: PetSpeciesConfig['animations'] = {
  idle: { row: 0, frames: 4, fps: 4, loop: true },
  happy: { row: 1, frames: 4, fps: 7, loop: true },
  sad: { row: 2, frames: 4, fps: 3, loop: true },
  sleep: { row: 3, frames: 4, fps: 2, loop: true },
  celebrate: { row: 4, frames: 4, fps: 8, loop: false },
  curious: { row: 5, frames: 4, fps: 5, loop: true },
  interaction: { row: 6, frames: 4, fps: 8, loop: false },
};

const speciesRegistry = new Map<PetSpeciesId, PetSpeciesConfig>();

export const INITIAL_PET_SPECIES: PetSpeciesConfig[] = [
  {
    id: 'chinchilla',
    name: 'Chinchilla',
    description: 'Suave, curiosa y amante de los pequeños saltos cuando avanzas.',
    accentColor: '#BFD8F5',
    spritesheetPath: './sprites/chinchilla/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
  {
    id: 'guinea-pig',
    name: 'Cuyito',
    description: 'Tierno, tranquilo y muy feliz cuando celebras tus logros.',
    accentColor: '#F9D99A',
    spritesheetPath: './sprites/guinea-pig/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
  {
    id: 'bee',
    name: 'Abeja',
    description: 'Constante, alegre y lista para acompañarte paso a paso.',
    accentColor: '#F6C8D7',
    spritesheetPath: './sprites/bee/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
  {
    id: 'lizard',
    name: 'Lagartija',
    description: 'Ágil, serena y llena de energía verde cuando registras tus avances.',
    accentColor: '#B9E4CF',
    spritesheetPath: './sprites/lizard/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
  {
    id: 'dino',
    name: 'Dinosaurio',
    description: 'Un cuello largo azul tranquilo que observa todo tu progreso desde lo alto.',
    accentColor: '#BFD8F5',
    spritesheetPath: './sprites/dino/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
  {
    id: 'pencil',
    name: 'Lapicito',
    description: 'Creativo, flotante y listo para apuntar cada nuevo hábito contigo.',
    accentColor: '#F9D99A',
    spritesheetPath: './sprites/pencil/spritesheet.png',
    frameWidth: 48,
    frameHeight: 48,
    animations: DEFAULT_ANIMATIONS,
  },
];

for (const species of INITIAL_PET_SPECIES) {
  speciesRegistry.set(species.id, species);
}

/**
 * Allows registering additional pet species via configuration/assets
 * without modifying the habit engine.
 */
export function registerPetSpecies(config: PetSpeciesConfig): void {
  speciesRegistry.set(config.id, config);
}

export function getPetSpecies(id: PetSpeciesId): PetSpeciesConfig {
  return speciesRegistry.get(id) ?? INITIAL_PET_SPECIES[0];
}

export function listPetSpecies(): PetSpeciesConfig[] {
  return Array.from(speciesRegistry.values());
}

export function mapEmotionalStateToAnimation(
  emotionalState: PetEmotionalState,
  overrideAnimation?: PetAnimationState | null
): PetAnimationState {
  if (overrideAnimation) return overrideAnimation;
  switch (emotionalState) {
    case 'happy':
      return 'happy';
    case 'sad':
      return 'sad';
    case 'sleepy':
      return 'sleep';
    case 'curious':
      return 'curious';
    case 'neutral':
    default:
      return 'idle';
  }
}

export interface PetEmotionalInput {
  recentCompletionRate: number; // 0..100 over last 7 days
  daysSinceLastRecord: number;
  hasRestToday: boolean;
  isNightTime: boolean;
  justRecoveredFromPause: boolean;
}

/**
 * Evaluates pet emotional state non-punitively.
 * Never triggers extreme sadness from a single missed entry; no death or irreversible loss.
 */
export function evaluatePetEmotionalState(input: PetEmotionalInput): PetEmotionalState {
  if (input.isNightTime && input.daysSinceLastRecord === 0) {
    return 'sleepy';
  }
  if (input.justRecoveredFromPause) {
    return 'happy';
  }
  if (input.hasRestToday) {
    return input.recentCompletionRate >= 50 ? 'happy' : 'sleepy';
  }
  if (input.recentCompletionRate >= 70) {
    return 'happy';
  }
  if (input.daysSinceLastRecord >= 4 && input.recentCompletionRate < 25) {
    return 'sad';
  }
  if (input.daysSinceLastRecord >= 2) {
    return 'curious';
  }
  return 'neutral';
}

export function evaluateUnlockedMilestones(params: {
  existing: PetMilestoneId[];
  distinctActiveDays: number;
  totalCompleted: number;
  daysSinceCreated: number;
  recoveredFromPause: boolean;
}): PetMilestoneId[] {
  const unlocked = new Set<PetMilestoneId>(params.existing);
  if (params.distinctActiveDays >= 1) unlocked.add('first_day');
  if (params.distinctActiveDays >= 7) unlocked.add('first_week');
  if (params.daysSinceCreated >= 30 && params.distinctActiveDays >= 10) {
    unlocked.add('first_month');
  }
  if (params.totalCompleted >= 1) unlocked.add('first_goal');
  if (params.totalCompleted >= 10) unlocked.add('ten_completed');
  if (params.recoveredFromPause) unlocked.add('recovery_after_pause');
  return Array.from(unlocked);
}
