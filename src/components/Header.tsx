import React from 'react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types/quiz';

export const Header: React.FC = () => {
  const { route, navigate, firebaseUser, userStats, settings } = useApp();

  const navItems: Array<{ label: string; target: PageRoute }> = [
    { label: 'হোম', target: 'home' },
    { label: 'ক্যাটাগরি', target: 'categories' },
    { label: 'অনলাইন পরীক্ষা', target: 'exams' },
    { label: 'লিডারবোর্ড', target: 'leaderboard' },
    ...(firebaseUser ? [{ label: 'ড্যাশবোর্ড', target: 'dashboard' as PageRoute }] : [{ label: 'যোগাযোগ', target: 'contact' as PageRoute }]),
  ];

  const isActive = (target: PageRoute) => {
    if (target === 'categories' && (route === 'levels' || route === 'quiz')) return true;
    if (target === 'exams' && route === 'exam-play') return true;
    if (target === 'dashboard' && (route === 'profile' || route === 'points-history' || route === 'withdraw' || route === 'admin')) return true;
    return route === target;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-display shrink-0 whitespace-nowrap bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 sm:text-2xl"
        >
          {settings.siteName || 'QUIZ EARN'}
        </button>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="প্রধান নেভিগেশন">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => navigate(item.target)}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive(item.target)
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => navigate(userStats?.role === 'admin' && route !== 'admin' ? 'profile' : 'profile')}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {userStats?.displayName ? userStats.displayName.slice(0, 14) : 'প্রোফাইল'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              লগইন করুন
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
