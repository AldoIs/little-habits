import React, { Suspense, lazy, useState } from 'react';
import { BarChart2, Calendar, CheckSquare, Heart, Home, Settings } from 'lucide-react';
import { AppProvider, useApp } from './AppContext';
import { t } from '@/shared/i18n/translations';
import { DashboardScreen } from '@/features/dashboard/DashboardScreen';
import { HabitsScreen } from '@/features/habits/HabitsScreen';
import { OnboardingScreen } from '@/features/pet/OnboardingScreen';

const CalendarScreen = lazy(() =>
  import('@/features/calendar/CalendarScreen').then((m) => ({ default: m.CalendarScreen }))
);
const AnalyticsScreen = lazy(() =>
  import('@/features/analytics/AnalyticsScreen').then((m) => ({ default: m.AnalyticsScreen }))
);
const PetScreen = lazy(() =>
  import('@/features/pet/PetScreen').then((m) => ({ default: m.PetScreen }))
);
const SettingsScreen = lazy(() =>
  import('@/features/settings/SettingsScreen').then((m) => ({ default: m.SettingsScreen }))
);

type TabId = 'home' | 'habits' | 'calendar' | 'analytics' | 'pet' | 'settings';

const AppShell: React.FC = () => {
  const { ready, settings, activePet } = useApp();
  const [tab, setTab] = useState<TabId>('home');

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF1D6]">
        <div className="pixel-card px-6 py-4 bg-[#FFFDF8] text-sm font-bold">
          Cargando Little Habits...
        </div>
      </div>
    );
  }

  if (!settings.onboardingCompleted || !activePet) {
    return <OnboardingScreen />;
  }

  const lang = settings.language;
  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: t(lang, 'navHome'), icon: <Home className="w-4 h-4" /> },
    { id: 'habits', label: t(lang, 'navHabits'), icon: <CheckSquare className="w-4 h-4" /> },
    { id: 'calendar', label: t(lang, 'navCalendar'), icon: <Calendar className="w-4 h-4" /> },
    { id: 'analytics', label: t(lang, 'navAnalytics'), icon: <BarChart2 className="w-4 h-4" /> },
    { id: 'pet', label: t(lang, 'navPet'), icon: <Heart className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FFF1D6] pb-24">
      <header className="sticky top-0 z-30 bg-[#FFF1D6]/95 backdrop-blur border-b-2 border-[#2D2424] px-4 py-2.5">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <span className="font-extrabold text-base tracking-tight">Little Habits</span>
          <button
            type="button"
            aria-label="Ajustes"
            onClick={() => setTab(tab === 'settings' ? 'home' : 'settings')}
            className={`pixel-btn p-1.5 ${
              tab === 'settings' ? 'bg-[#F9D99A]' : 'bg-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto p-4">
        <Suspense
          fallback={
            <div className="pixel-card p-6 text-center text-xs font-bold bg-[#FFFDF8]">
              Cargando vista...
            </div>
          }
        >
          {tab === 'home' && <DashboardScreen />}
          {tab === 'habits' && <HabitsScreen />}
          {tab === 'calendar' && <CalendarScreen />}
          {tab === 'analytics' && <AnalyticsScreen />}
          {tab === 'pet' && <PetScreen />}
          {tab === 'settings' && <SettingsScreen />}
        </Suspense>
      </main>

      <nav
        aria-label="Navegación principal"
        className="fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF8] border-t-2 border-[#2D2424] px-2 py-1.5"
      >
        <div className="max-w-xl mx-auto grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-lg text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#F6C8D7] border-2 border-[#2D2424]'
                    : 'text-[#5C4D4D]'
                }`}
              >
                {item.icon}
                <span className="mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <AppShell />
  </AppProvider>
);
