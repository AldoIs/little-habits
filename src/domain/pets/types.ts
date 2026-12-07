export type PetSpeciesId = 'chinchilla' | 'guinea-pig' | 'bee' | 'lizard' | 'dino' | 'pencil' | (string & {});

export type PetEmotionalState = 'happy' | 'neutral' | 'curious' | 'sleepy' | 'sad';

export type PetAnimationState =
  | 'idle'
  | 'happy'
  | 'sad'
  | 'sleep'
  | 'celebrate'
  | 'curious'
  | 'interaction';

export type PetMilestoneId =
  | 'first_day'
  | 'first_week'
  | 'first_month'
  | 'first_goal'
  | 'ten_completed'
  | 'recovery_after_pause';

export interface PetSpriteAnimationSpec {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface PetSpeciesConfig {
  id: PetSpeciesId;
  name: string;
  description: string;
  accentColor: string;
  spritesheetPath: string;
  frameWidth: number;
  frameHeight: number;
  animations: Record<PetAnimationState, PetSpriteAnimationSpec>;
}

export interface Pet {
  id: string;
  speciesId: PetSpeciesId;
  name: string;
  emotionalState: PetEmotionalState;
  unlockedMilestones: PetMilestoneId[];
  equippedAccessory?: PetAccessoryId;
  equippedRoomTheme?: PetRoomThemeId;
  foodPieces: number;
  lastFedAt?: string;
  totalCompletedHabits: number;
  createdAt: string;
  updatedAt: string;
}

export type PetAccessoryId = 'none' | 'leaf_crown' | 'pastel_scarf' | 'gold_star';
export type PetRoomThemeId = 'cream' | 'mint_garden' | 'starry_lavender';
export type PetSnackId = 'berry' | 'leaf' | 'honey' | 'seed';

export interface PetSnack {
  id: PetSnackId;
  name: string;
  nameEn: string;
  favoriteOf: PetSpeciesId;
  color: string;
}

export const PET_SNACKS: PetSnack[] = [
  { id: 'berry', name: 'Fresa dulce', nameEn: 'Sweet berry', favoriteOf: 'guinea-pig', color: '#F6C8D7' },
  { id: 'leaf', name: 'Hojita fresca', nameEn: 'Fresh leaf', favoriteOf: 'lizard', color: '#B9E4CF' },
  { id: 'honey', name: 'Gota de miel', nameEn: 'Honey drop', favoriteOf: 'bee', color: '#F9D99A' },
  { id: 'seed', name: 'Semillita', nameEn: 'Crunchy seed', favoriteOf: 'chinchilla', color: '#BFD8F5' },
];

export interface PetRewardItem {
  id: string;
  kind: 'accessory' | 'room';
  name: string;
  requiredMilestone?: PetMilestoneId;
  previewColor: string;
}

export const PET_REWARDS: PetRewardItem[] = [
  { id: 'none', kind: 'accessory', name: 'Sin accesorio', previewColor: '#FFFDF8' },
  { id: 'leaf_crown', kind: 'accessory', name: 'Corazón pastel', requiredMilestone: 'first_day', previewColor: '#F6C8D7' },
  { id: 'pastel_scarf', kind: 'accessory', name: 'Moño menta', requiredMilestone: 'first_week', previewColor: '#B9E4CF' },
  { id: 'gold_star', kind: 'accessory', name: 'Estrella dorada', requiredMilestone: 'ten_completed', previewColor: '#F9D99A' },
  { id: 'cream', kind: 'room', name: 'Cuarto crema', previewColor: '#FFF1D6' },
  { id: 'mint_garden', kind: 'room', name: 'Jardín menta', requiredMilestone: 'first_goal', previewColor: '#B9E4CF' },
  { id: 'starry_lavender', kind: 'room', name: 'Noche lavanda', requiredMilestone: 'first_month', previewColor: '#D9C8F2' },
];

export interface PetEvent {
  id: string;
  petId: string;
  type:
    | 'habit_completed'
    | 'habit_partial'
    | 'rest_day'
    | 'pet_interacted'
    | 'pet_fed'
    | 'milestone_unlocked'
    | 'recovery'
    | 'species_changed';
  message: string;
  createdAt: string;
}

export const PET_MILESTONE_LABELS: Record<
  PetMilestoneId,
  { title: string; description: string }
> = {
  first_day: {
    title: 'Primer día',
    description: 'Registraste tu primer hábito en Little Habits.',
  },
  first_week: {
    title: 'Primera semana',
    description: 'Completaste hábitos durante 7 días distintos.',
  },
  first_month: {
    title: 'Primer mes',
    description: 'Llevas 30 días o más construyendo tus hábitos.',
  },
  first_goal: {
    title: 'Primer objetivo',
    description: 'Alcanzaste tu primer objetivo completo.',
  },
  ten_completed: {
    title: 'Diez actividades',
    description: 'Completaste 10 actividades en total.',
  },
  recovery_after_pause: {
    title: 'Regreso amable',
    description: 'Retomaste tus hábitos después de una pausa sin rendirte.',
  },
};
