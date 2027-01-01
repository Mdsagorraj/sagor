import React from 'react';
import { ArrowRight, Clock, ShieldCheck, Layers, Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { AdverticaBanner, AdverticaDirectLink, AdsterraBanner728x90, AdsterraBanner300x250, AdsterraNativeBanner } from '../components/AdsModule';
import { toBnNumber } from '../utils/bengali';

const HERO_IMG = '/src/assets/images/hero_quiz_learning_1798730521733.jpg';
const EXAM_IMG = '/src/assets/images/exam_hall_illustration_1798730524203.jpg';
const TROPHY_IMG = '/src/assets/images/leaderboard_trophy_art_1798730524175.jpg';

export const HomePage: React.FC = () => {
  const {
    navigate,
    categories,
    platformStats,
    settings,
    firebaseUser,
    setSelectedCategoryId,
  } = useApp();

  const handleOpenCategory = (catId: string) => {
    setSelectedCategoryId(catId);
    navigate('levels');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="text-sm font-semibold text-blue-700">
            বাংলা কুইজ ও অনলাইন পরীক্ষা প্ল্যাটফর্ম
          </p>
          <h1
            className="font-display mt-3 text-4xl font-extrabold leading-[1.15] tracking-tight text-slate-900 sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            জ্ঞান যাচাই করুন,{' '}
            <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              লেভেল আনলক করুন
            </span>{' '}
            ও পয়েন্ট অর্জন করুন
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            {settings.taglineBn}। ১১টি জনপ্রিয় বিষয়ে ১০০টি ধাপে সাজানো বাংলা কুইজ, সময়ভিত্তিক অনলাইন পরীক্ষা এবং সার্ভার-যাচাইকৃত নিরাপদ পয়েন্ট সিস্টেম।
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('categories')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <span>কুইজ শুরু করুন</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(firebaseUser ? 'exams' : 'auth')}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-300 hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {firebaseUser ? 'অনলাইন পরীক্ষা দিন' : 'Continue with Google'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[260px] overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-blue-50 via-white to-violet-50">
            <img
              src={HERO_IMG}
              alt="শিক্ষার্থীরা একসাথে বাংলা কুইজ ও পরীক্ষা প্রস্তুতি নিচ্ছে"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        </div>
      </section>

      {/* 4-column Platform KPI Strip */}
      <section className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">কুইজ বিষয়</span>
            <Layers className="h-4 w-4 text-blue-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-bold text-slate-900">
            {toBnNumber(platformStats.totalCategories)}টি
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">মোট লেভেল</span>
            <Award className="h-4 w-4 text-violet-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-bold text-slate-900">
            ১–{toBnNumber(platformStats.totalLevels)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">অনলাইন পরীক্ষা</span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="font-display tabular-nums mt-2 text-3xl font-bold text-slate-900">
            {toBnNumber(platformStats.totalExams)}টি
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-sm font-medium">সার্ভার সুরক্ষা</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-slate-900">১০০% যাচাইকৃত</p>
        </div>
      </section>

      {/* Responsive Ad Banners */}
      {settings.ads.showOnHome && (
        <div className="mt-10 space-y-4">
          <AdsterraBanner728x90 enabled={settings.ads.adsterraBannerEnabled ?? true} />
          <AdverticaBanner enabled={settings.ads.adverticaEnabled} />
          <AdverticaDirectLink enabled={settings.ads.adverticaDirectLinkEnabled ?? true} />
        </div>
      )}

      {/* Bengali Categories Section */}
      <section className="mt-14">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              জনপ্রিয় কুইজ ক্যাটাগরি
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              পছন্দের বিষয় বেছে নিয়ে লেভেল ১ থেকে অনুশীলন শুরু করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('categories')}
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 hover:underline"
          >
            সবগুলো দেখুন ({toBnNumber(categories.length)})
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.slice(0, 9).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleOpenCategory(cat.id)}
              className="group flex flex-col items-start rounded-2xl border border-slate-200/80 bg-white p-5 text-left transition-all hover:border-blue-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: cat.accentHex || '#2563EB' }}
              >
                <CategoryIcon iconKey={cat.iconKey} className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-4 text-lg font-bold text-slate-900 group-hover:text-blue-700">
                {cat.nameBn}
              </h3>
              <p className="mt-1 line-clamp-2 text-sm text-slate-600">{cat.descriptionBn}</p>
              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-slate-500">
                <span>১০০ লেভেল</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{toBnNumber(cat.questionCount ?? 5)}+ প্রশ্ন</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {settings.ads.showOnHome && (
        <div className="mt-12">
          <AdsterraNativeBanner enabled={settings.ads.adsterraNativeEnabled ?? true} />
        </div>
      )}

      {/* Feature Split: Online Exam + Leaderboard */}
      <section className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          <div className="h-52 w-full overflow-hidden bg-slate-100">
            <img
              src={EXAM_IMG}
              alt="সময়ভিত্তিক অনলাইন পরীক্ষা"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <div className="flex flex-1 flex-col p-6">
            <p className="text-xs font-semibold text-blue-700">সময়ভিত্তিক মূল্যায়ন</p>
            <h3 className="font-display mt-1.5 text-2xl font-bold text-slate-900">
              অনলাইন পরীক্ষা হল
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              নির্দিষ্ট সময়ের মধ্যে এলোমেলো প্রশ্নের উত্তর দিন। সময় শেষ হলে স্বয়ংক্রিয়ভাবে জমা হবে এবং সাথে সাথেই সঠিক ও ভুল উত্তরের ব্যাখ্যাসহ ফলাফল দেখবেন।
            </p>
            <button
              type="button"
              onClick={() => navigate('exams')}
              className="mt-5 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <span>পরীক্ষা দেখুন</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
          <div className="h-52 w-full overflow-hidden bg-slate-100">
            <img
              src={TROPHY_IMG}
              alt="শীর্ষ শিক্ষার্থীদের লিডারবোর্ড"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
          <div className="flex flex-1 flex-col p-6">
            <p className="text-xs font-semibold text-violet-700">প্রতিযোগিতা ও স্বীকৃতি</p>
            <h3 className="font-display mt-1.5 text-2xl font-bold text-slate-900">
              সর্বোচ্চ পয়েন্ট লিডারবোর্ড
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              সঠিক উত্তর দিয়ে পয়েন্ট অর্জন করুন এবং সারাদেশের শিক্ষার্থীদের সাথে আপনার অবস্থান তুলনা করুন। সব পয়েন্ট সার্ভার থেকে নিরাপদে হিসাব করা হয়।
            </p>
            <button
              type="button"
              onClick={() => navigate('leaderboard')}
              className="mt-5 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
            >
              <span>লিডারবোর্ড দেখুন</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {settings.ads.showOnHome && (
        <div className="mt-12 flex justify-center">
          <AdsterraBanner300x250 enabled={settings.ads.adsterraRectEnabled ?? true} />
        </div>
      )}
    </div>
  );
};
