import React from 'react';
import { Home, Grid2x2, ClipboardCheck, Trophy, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types/quiz';

export const MobileBottomNav: React.FC = () => {
  const { route, navigate, firebaseUser } = useApp();

  // Hide bottom bar during active timed exam/quiz focus modes
  if (route === 'quiz' || route === 'exam-play') return null;

  const tabs: Array<{ label: string; target: PageRoute; icon: React.ComponentType<{ className?: string }> }> = [
    { label: 'হোম', target: 'home', icon: Home },
    { label: 'কুইজ', target: 'categories', icon: Grid2x2 },
    { label: 'পরীক্ষা', target: 'exams', icon: ClipboardCheck },
    { label: 'র‍্যাংক', target: 'leaderboard', icon: Trophy },
    { label: firebaseUser ? 'অ্যাকাউন্ট' : 'লগইন', target: firebaseUser ? 'dashboard' : 'auth', icon: User },
  ];

  const isTabActive = (target: PageRoute) => {
    if (target === 'categories' && route === 'levels') return true;
    if (target === 'dashboard' && (route === 'profile' || route === 'points-history' || route === 'withdraw' || route === 'admin')) return true;
    return route === target;
  };

  return (
    <nav
      aria-label="মোবাইল নেভিগেশন"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 pb-safe backdrop-blur-md md:hidden"
    >
      <div className="grid h-14 grid-cols-5 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = isTabActive(tab.target);
          return (
            <button
              key={tab.target}
              type="button"
              onClick={() => navigate(tab.target)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
                active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} />
              <span className="truncate whitespace-nowrap leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
