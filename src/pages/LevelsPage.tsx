import React, { useState } from 'react';
import { ArrowLeft, Lock, Play, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { QuizAdInterstitial } from '../components/QuizAdInterstitial';
import { toBnNumber, getLevelTitleBn } from '../utils/bengali';

const RANGES = [
  { label: '১–২০', start: 1, end: 20 },
  { label: '২১–৪০', start: 21, end: 40 },
  { label: '৪১–৬০', start: 41, end: 60 },
  { label: '৬১–৮০', start: 61, end: 80 },
  { label: '৮১–১০০', start: 81, end: 100 },
];

export const LevelsPage: React.FC = () => {
  const {
    categories,
    selectedCategoryId,
    setSelectedLevel,
    userStats,
    firebaseUser,
    settings,
    navigate,
    showToast,
  } = useApp();

  const [rangeIndex, setRangeIndex] = useState(0);
  const [pendingLevel, setPendingLevel] = useState<number | null>(null);

  const category = categories.find((c) => c.id === selectedCategoryId) || categories[0];
  const unlockedLevel = userStats?.unlockedLevels?.[category.id] || 1;
  const bestScores = userStats?.bestScores?.[category.id] || {};
  const isAdmin = userStats?.role === 'admin';
  const activeRange = RANGES[rangeIndex];

  const levels = Array.from(
    { length: activeRange.end - activeRange.start + 1 },
    (_, i) => activeRange.start + i
  );

  const interstitialActive =
    Boolean(settings.ads.quizInterstitialEnabled ?? true) &&
    Boolean((settings.ads.adsterraRectEnabled ?? true) || settings.ads.adverticaEnabled);

  const handleSelectLevel = (lvl: number, isUnlocked: boolean) => {
    if (!firebaseUser) {
      showToast('কুইজ খেলতে অনুগ্রহ করে প্রথমে লগইন করুন।', 'info');
      navigate('auth');
      return;
    }
    if (!isUnlocked && !isAdmin) {
      showToast(`লেভেল ${toBnNumber(lvl)} আনলক করতে আগে লেভেল ${toBnNumber(unlockedLevel)} সম্পন্ন করুন।`, 'info');
      return;
    }
    if (interstitialActive) {
      setPendingLevel(lvl);
      return;
    }
    setSelectedLevel(lvl);
    navigate('quiz');
  };

  const handleConfirmStart = () => {
    if (pendingLevel === null) return;
    const lvl = pendingLevel;
    setPendingLevel(null);
    setSelectedLevel(lvl);
    navigate('quiz');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('categories')}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>সকল ক্যাটাগরি</span>
      </button>

      {/* Category Header */}
      <div className="mt-4 flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white"
            style={{ backgroundColor: category.accentHex || '#2563EB' }}
          >
            <CategoryIcon iconKey={category.iconKey} className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {category.nameBn}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              বর্তমান আনলক লেভেল: {toBnNumber(unlockedLevel)} · পাস করতে প্রয়োজন {toBnNumber(settings.points.passPercentageQuiz)}%
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelectLevel(unlockedLevel, true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
        >
          <Play className="h-4 w-4" />
          <span>লেভেল {toBnNumber(unlockedLevel)} খেলুন</span>
        </button>
      </div>

      {/* Range Segmented Control */}
      <div className="mt-6 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1.5">
        {RANGES.map((r, idx) => (
          <button
            key={r.label}
            type="button"
            onClick={() => setRangeIndex(idx)}
            className={`min-h-[38px] flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
              rangeIndex === idx
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            লেভেল {r.label}
          </button>
        ))}
      </div>

      {/* Level Cards Grid */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {levels.map((lvl) => {
          const isUnlocked = lvl <= unlockedLevel || isAdmin;
          const best = bestScores[String(lvl)];
          const completed = typeof best === 'number' && best >= settings.points.passPercentageQuiz;

          return (
            <button
              key={lvl}
              type="button"
              onClick={() => handleSelectLevel(lvl, isUnlocked)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                completed
                  ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-400'
                  : isUnlocked
                    ? 'border-blue-200 bg-white hover:border-blue-500 hover:-translate-y-0.5'
                    : 'border-slate-200 bg-slate-50/80 text-slate-400'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className={`font-display tabular-nums text-xl font-extrabold ${isUnlocked ? 'text-slate-900' : 'text-slate-400'}`}>
                  {toBnNumber(lvl)}
                </span>
                {completed ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : isUnlocked ? (
                  <Play className="h-4 w-4 text-blue-600" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-400" />
                )}
              </div>

              <div className="mt-3">
                <p className={`text-xs font-medium ${isUnlocked ? 'text-slate-600' : 'text-slate-400'}`}>
                  {getLevelTitleBn(lvl)}
                </p>
                <p className="tabular-nums mt-0.5 text-xs text-slate-500">
                  {completed
                    ? `সেরা স্কোর: ${toBnNumber(best)}%`
                    : isUnlocked
                      ? 'শুরু করার জন্য প্রস্তুত'
                      : 'লক করা আছে'}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <QuizAdInterstitial
        open={pendingLevel !== null}
        phase="before"
        adsterraRectEnabled={settings.ads.adsterraRectEnabled ?? true}
        adverticaEnabled={settings.ads.adverticaEnabled}
        onContinue={handleConfirmStart}
        onClose={() => setPendingLevel(null)}
      />
    </div>
  );
};
