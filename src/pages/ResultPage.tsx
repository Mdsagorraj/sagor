import React from 'react';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AdverticaBanner, AdverticaDirectLink, AdsterraBanner300x250, AdsterraNativeBanner } from '../components/AdsModule';
import { toBnNumber, formatTimer } from '../utils/bengali';

const OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'];

export const ResultPage: React.FC = () => {
  const {
    latestResult,
    settings,
    setSelectedCategoryId,
    setSelectedLevel,
    navigate,
  } = useApp();

  if (!latestResult) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">কোনো ফলাফল পাওয়া যায়নি</h1>
          <p className="mt-2 text-sm text-slate-600">ফলাফল দেখতে একটি কুইজ বা অনলাইন পরীক্ষা সম্পন্ন করুন।</p>
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
          >
            কুইজ শুরু করুন
          </button>
        </div>
      </div>
    );
  }

  const r = latestResult;

  const handleNextLevel = () => {
    setSelectedCategoryId(r.categoryId);
    setSelectedLevel(r.nextUnlockedLevel || (r.level ? r.level + 1 : 1));
    navigate('quiz');
  };

  const handleRetry = () => {
    if (r.mode === 'exam') {
      navigate('exams');
    } else {
      setSelectedCategoryId(r.categoryId);
      setSelectedLevel(r.level || 1);
      navigate('quiz');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Result Summary Card */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 text-center sm:p-10">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            r.passed ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
          }`}
        >
          {r.passed ? <Trophy className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
        </div>

        <p className={`mt-4 text-sm font-semibold ${r.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
          {r.passed ? 'অভিনন্দন! আপনি উত্তীর্ণ হয়েছেন' : 'আরেকবার চেষ্টা করুন'}
        </p>
        <h1 className="font-display mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          {r.mode === 'exam' ? r.examTitleBn : `${r.categoryNameBn} — লেভেল ${toBnNumber(r.level || 1)}`}
        </h1>

        {r.autoSubmitted && (
          <p className="mt-2 text-xs font-medium text-amber-700">
            সময় শেষ হওয়ার কারণে পরীক্ষাটি স্বয়ংক্রিয়ভাবে জমা নেওয়া হয়েছে।
          </p>
        )}

        {r.unlockedNextLevel && r.nextUnlockedLevel && (
          <div className="mx-auto mt-4 max-w-md rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800">
            পরবর্তী লেভেল {toBnNumber(r.nextUnlockedLevel)} আনলক হয়েছে!
          </div>
        )}

        {/* Metrics Row */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-500">শতকরা স্কোর</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
              {toBnNumber(r.percentage)}%
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 p-4">
            <p className="text-xs font-medium text-emerald-700">সঠিক উত্তর</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-emerald-800">
              {toBnNumber(r.correctCount)}/{toBnNumber(r.totalQuestions)}
            </p>
          </div>
          <div className="rounded-2xl bg-rose-50/70 p-4">
            <p className="text-xs font-medium text-rose-700">ভুল উত্তর</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-rose-800">
              {toBnNumber(r.wrongCount)}
            </p>
          </div>
          <div className="rounded-2xl bg-blue-50/80 p-4">
            <p className="text-xs font-medium text-blue-700">অর্জিত পয়েন্ট</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-blue-800">
              +{toBnNumber(r.pointsEarned)}
            </p>
          </div>
        </div>

        {typeof r.timeTakenSeconds === 'number' && (
          <p className="tabular-nums mt-4 text-xs text-slate-500">
            মোট সময় ব্যয়: {formatTimer(r.timeTakenSeconds)}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {r.mode === 'quiz' && r.passed && (r.level || 1) < settings.points.maxLevels && (
            <button
              type="button"
              onClick={handleNextLevel}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95"
            >
              <span>পরবর্তী লেভেল খেলুন</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{r.mode === 'exam' ? 'অন্য পরীক্ষা দিন' : 'আবার খেলুন'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="inline-flex min-h-[46px] items-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            ড্যাশবোর্ডে যান
          </button>
        </div>
      </div>

      {settings.ads.showOnResult && (
        <div className="mt-8 space-y-4">
          <AdsterraBanner300x250 enabled={settings.ads.adsterraRectEnabled ?? true} />
          <AdsterraNativeBanner enabled={settings.ads.adsterraNativeEnabled ?? true} />
          <AdverticaBanner enabled={settings.ads.adverticaEnabled} />
          <AdverticaDirectLink enabled={settings.ads.adverticaDirectLinkEnabled ?? true} />
        </div>
      )}

      {/* Answer Review */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-slate-900">সঠিক ও ভুল উত্তরের পর্যালোচনা</h2>
        <div className="mt-4 space-y-4">
          {r.review.map((item, idx) => (
            <div
              key={`${item.questionId}-${idx}`}
              className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {toBnNumber(idx + 1)}. {item.questionText}
                </h3>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-xs font-semibold ${
                    item.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {item.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      সঠিক
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4" />
                      {item.selectedIndex === -1 ? 'উত্তর দেওয়া হয়নি' : 'ভুল'}
                    </>
                  )}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {item.options.map((opt, optIdx) => {
                  const isRight = optIdx === item.correctIndex;
                  const isPicked = optIdx === item.selectedIndex;
                  return (
                    <div
                      key={optIdx}
                      className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                        isRight
                          ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900'
                          : isPicked
                            ? 'border-rose-300 bg-rose-50 text-rose-900'
                            : 'border-slate-100 bg-slate-50/70 text-slate-600'
                      }`}
                    >
                      <span className="mr-2 font-bold">{OPTION_LABELS[optIdx]}.</span>
                      <span>{opt}</span>
                      {isRight && <span className="ml-2 text-xs text-emerald-700">(সঠিক উত্তর)</span>}
                      {isPicked && !isRight && <span className="ml-2 text-xs text-rose-700">(আপনার উত্তর)</span>}
                    </div>
                  );
                })}
              </div>

              {item.explanation && (
                <p className="mt-3 rounded-xl bg-slate-50 px-4 py-2.5 text-sm leading-relaxed text-slate-700">
                  <strong className="font-semibold text-slate-900">ব্যাখ্যা:</strong> {item.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
