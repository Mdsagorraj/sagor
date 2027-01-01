import React from 'react';
import { Award, CheckCircle2, ClipboardCheck, Layers, ArrowRight, ShieldCheck, LogOut, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdverticaBanner, AdverticaDirectLink, AdsterraBanner728x90 } from '../components/AdsModule';
import { toBnNumber, formatBnDateTime } from '../utils/bengali';

export const DashboardPage: React.FC = () => {
  const {
    firebaseUser,
    userStats,
    categories,
    quizHistory,
    examHistory,
    settings,
    setSelectedCategoryId,
    setLatestResult,
    navigate,
    logout,
  } = useApp();

  if (!firebaseUser) {
    return null;
  }

  const unlockedValues = Object.values(userStats?.unlockedLevels || {});
  const highestLevel = unlockedValues.length ? Math.max(...unlockedValues) : 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-blue-700">স্বাগতম</p>
          <h1 className="font-display mt-0.5 text-3xl font-extrabold text-slate-900">
            {userStats?.displayName || firebaseUser.displayName || 'শিক্ষার্থী'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{settings.announcementBn}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <span>নতুন কুইজ খেলুন</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate('withdraw')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Wallet className="h-4 w-4" />
            <span>টাকা উত্তোলন</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('points-history')}
            className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            পয়েন্ট ইতিহাস
          </button>
          {userStats?.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>অ্যাডমিন প্যানেল</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">মোট পয়েন্ট</span>
            <Award className="h-4 w-4 text-blue-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
            {toBnNumber(userStats?.totalPoints || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">সম্পন্ন কুইজ</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
            {toBnNumber(userStats?.completedQuizzes || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">সম্পন্ন পরীক্ষা</span>
            <ClipboardCheck className="h-4 w-4 text-violet-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
            {toBnNumber(userStats?.completedExams || 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">সর্বোচ্চ লেভেল</span>
            <Layers className="h-4 w-4 text-amber-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-extrabold text-slate-900">
            {toBnNumber(highestLevel)}/{toBnNumber(settings.points.maxLevels)}
          </p>
        </div>
      </div>

      {settings.ads.showOnDashboard && (
        <div className="mt-8 space-y-4">
          <AdsterraBanner728x90 enabled={settings.ads.adsterraBannerEnabled ?? true} />
          <AdverticaBanner enabled={settings.ads.adverticaEnabled} />
          <AdverticaDirectLink enabled={settings.ads.adverticaDirectLinkEnabled ?? true} />
        </div>
      )}

      {/* Level Progress per Category */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-900">বিষয়ভিত্তিক অগ্রগতি</h2>
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="text-sm font-semibold text-blue-600 hover:underline"
          >
            সব দেখুন
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 6).map((cat) => {
            const lvl = userStats?.unlockedLevels?.[cat.id] || 1;
            const pct = Math.min(100, Math.round((lvl / settings.points.maxLevels) * 100));
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategoryId(cat.id);
                  navigate('levels');
                }}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 text-left transition-colors hover:border-blue-300"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">{cat.nameBn}</h3>
                  <span className="tabular-nums text-xs font-semibold text-blue-700">
                    লেভেল {toBnNumber(lvl)}
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(4, pct)}%`, backgroundColor: cat.accentHex || '#2563EB' }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Results */}
      <section className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-slate-900">সাম্প্রতিক কুইজ ফলাফল</h2>
          {quizHistory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">আপনি এখনো কোনো কুইজ সম্পন্ন করেননি।</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {quizHistory.slice(0, 5).map((item) => (
                <div key={item.attemptId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.categoryNameBn} · লেভেল {toBnNumber(item.level || 1)}
                    </p>
                    <p className="tabular-nums text-xs text-slate-500">
                      {formatBnDateTime(item.submittedAt)} · {toBnNumber(item.percentage)}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLatestResult(item);
                      navigate('result');
                    }}
                    className="tabular-nums text-sm font-semibold text-blue-700 hover:underline"
                  >
                    +{toBnNumber(item.pointsEarned)}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-slate-900">সাম্প্রতিক পরীক্ষার ফলাফল</h2>
          {examHistory.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">আপনি এখনো কোনো অনলাইন পরীক্ষায় অংশগ্রহণ করেননি।</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {examHistory.slice(0, 5).map((item) => (
                <div key={item.attemptId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.examTitleBn || item.categoryNameBn}
                    </p>
                    <p className="tabular-nums text-xs text-slate-500">
                      {formatBnDateTime(item.submittedAt)} · {toBnNumber(item.percentage)}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLatestResult(item);
                      navigate('result');
                    }}
                    className="tabular-nums text-sm font-semibold text-violet-700 hover:underline"
                  >
                    +{toBnNumber(item.pointsEarned)}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
