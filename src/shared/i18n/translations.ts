import type { AppLanguage } from '@/domain/settings/types';

export const TRANSLATIONS = {
  es: {
    navHome: 'Home',
    navHabits: 'Hábitos',
    navCalendar: 'Calendario',
    navAnalytics: 'Estadísticas',
    navPet: 'Mascota',
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    newHabitBtn: 'Hábito',
    todaysHabits: 'Hábitos de hoy',
    settingsTitle: 'Ajustes y Sistema',
    languageTitle: 'Idioma / Language',
    themeTitle: 'Tema visual',
    animationsTitle: 'Animaciones de mascota',
    animationsDesc: 'Puedes desactivarlas si prefieres reducir movimiento.',
    petTitle: 'Mi Mascota',
    petEdit: 'Editar',
    petPetBtn: 'Acariciar',
    petFeedBtn: 'Alimentar (-1)',
    petFoodLabel: 'Piezas de comida',
    calendarTab: 'Calendario',
    notesTab: 'Notas',
    notesSearchPlaceholder: 'Buscar en tus notas...',
    notesEmpty: 'Aún no hay notas que coincidan con tu búsqueda.',
  },
  en: {
    navHome: 'Home',
    navHabits: 'Habits',
    navCalendar: 'Calendar',
    navAnalytics: 'Analytics',
    navPet: 'Pet',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    newHabitBtn: 'Habit',
    todaysHabits: "Today's habits",
    settingsTitle: 'Settings & System',
    languageTitle: 'Language / Idioma',
    themeTitle: 'Visual theme',
    animationsTitle: 'Pet animations',
    animationsDesc: 'You can disable them if you prefer reduced motion.',
    petTitle: 'My Pet',
    petEdit: 'Edit',
    petPetBtn: 'Pet',
    petFeedBtn: 'Feed (-1)',
    petFoodLabel: 'Food pieces',
    calendarTab: 'Calendar',
    notesTab: 'Notes',
    notesSearchPlaceholder: 'Search your notes...',
    notesEmpty: 'No notes match your search yet.',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.es;

export function t(lang: AppLanguage | undefined, key: TranslationKey): string {
  return TRANSLATIONS[lang ?? 'es'][key];
}
