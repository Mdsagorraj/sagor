import React, { useState, useMemo } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { AdverticaBanner, AdsterraBanner728x90 } from '../components/AdsModule';
import { toBnNumber } from '../utils/bengali';

export const CategoriesPage: React.FC = () => {
  const { categories, userStats, settings, setSelectedCategoryId, navigate } = useApp();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.nameBn.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.descriptionBn.toLowerCase().includes(q)
    );
  }, [categories, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">কুইজ ক্যাটাগরি</h1>
          <p className="mt-1 text-sm text-slate-600">
            মোট {toBnNumber(categories.length)}টি বিষয়ে ১০০টি করে লেভেল। যেকোনো একটি বিষয় নির্বাচন করুন।
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="বিষয় খুঁজুন..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
      </div>

      {settings.ads.showOnCategories && (
        <div className="mt-6 space-y-4">
          <AdsterraBanner728x90 enabled={settings.ads.adsterraBannerEnabled ?? true} />
          <AdverticaBanner enabled={settings.ads.adverticaEnabled} />
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">কোনো ক্যাটাগরি পাওয়া যায়নি।</p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 text-sm font-semibold text-blue-600 hover:underline"
          >
            সার্চ মুছে ফেলুন
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat) => {
            const unlocked = userStats?.unlockedLevels?.[cat.id] || 1;
            const progressPercent = Math.min(100, Math.round((unlocked / settings.points.maxLevels) * 100));
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategoryId(cat.id);
                  navigate('levels');
                }}
                className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-6 text-left transition-all hover:border-blue-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="flex w-full items-start justify-between">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: cat.accentHex || '#2563EB' }}
                  >
                    <CategoryIcon iconKey={cat.iconKey} className="h-6 w-6" />
                  </div>
                  <ArrowRight className="h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-blue-600" />
                </div>

                <h2 className="font-display mt-4 text-xl font-bold text-slate-900 group-hover:text-blue-700">
                  {cat.nameBn}
                </h2>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                  {cat.descriptionBn}
                </p>

                <div className="mt-5 w-full">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="tabular-nums">আনলক: লেভেল {toBnNumber(unlocked)}/{toBnNumber(settings.points.maxLevels)}</span>
                    <span className="tabular-nums">{toBnNumber(cat.questionCount ?? 5)}+ প্রশ্ন</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.max(4, progressPercent)}%`, backgroundColor: cat.accentHex || '#2563EB' }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
