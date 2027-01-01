import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { QuizAdInterstitial } from '../components/QuizAdInterstitial';
import { toBnNumber } from '../utils/bengali';
import type { QuizCategory, QuizQuestionPublic, QuizSubmissionResult, UserStats } from '../types/quiz';

const OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'];

export const QuizPlayPage: React.FC = () => {
  const {
    selectedCategoryId,
    selectedLevel,
    firebaseUser,
    settings,
    navigate,
    setLatestResult,
    refreshMe,
    showToast,
  } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attemptId, setAttemptId] = useState('');
  const [category, setCategory] = useState<QuizCategory | null>(null);
  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPostAd, setShowPostAd] = useState(false);

  const loadQuiz = useCallback(async () => {
    if (!firebaseUser) {
      navigate('auth');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        attemptId: string;
        category: QuizCategory;
        level: number;
        questions: QuizQuestionPublic[];
      }>(`/api/quiz/questions?categoryId=${encodeURIComponent(selectedCategoryId)}&level=${selectedLevel}`, {}, true);

      setAttemptId(data.attemptId);
      setCategory(data.category);
      setQuestions(data.questions || []);
      setCurrentIndex(0);
      setAnswers({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'কুইজ লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, navigate, selectedCategoryId, selectedLevel]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (submitting || questions.length === 0) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest<{ result: QuizSubmissionResult; user: UserStats }>(
        '/api/quiz/submit',
        {
          method: 'POST',
          body: JSON.stringify({
            attemptId,
            categoryId: selectedCategoryId,
            level: selectedLevel,
            questionIds: questions.map((q) => q.id),
            answers,
          }),
        },
        true
      );
      setLatestResult(data.result);
      await refreshMe();
      const interstitialActive =
        Boolean(settings.ads.quizInterstitialEnabled ?? true) &&
        Boolean((settings.ads.adsterraRectEnabled ?? true) || settings.ads.adverticaEnabled);
      if (interstitialActive) {
        setShowPostAd(true);
      } else {
        navigate('result');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'উত্তর জমা দিতে সমস্যা হয়েছে।';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-600">সার্ভার থেকে কুইজ প্রশ্ন লোড হচ্ছে...</p>
      </div>
    );
  }

  if (error && questions.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="font-display mt-3 text-xl font-bold text-slate-900">কুইজ শুরু করা যায়নি</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('levels')}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              লেভেল তালিকায় ফিরুন
            </button>
            <button
              type="button"
              onClick={loadQuiz}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8">
          <p className="text-base font-medium text-slate-700">এই লেভেলে এখনো কোনো প্রশ্ন যুক্ত করা হয়নি।</p>
          <button
            type="button"
            onClick={() => navigate('levels')}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);
  const selectedOpt = answers[currentQ.id];
  const isLast = currentIndex === questions.length - 1;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Top Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => navigate('levels')}
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{category?.nameBn}</span>
          </button>
          <span className="tabular-nums font-semibold text-slate-700">
            লেভেল {toBnNumber(selectedLevel)} · প্রশ্ন {toBnNumber(currentIndex + 1)}/{toBnNumber(questions.length)}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Question Card */}
      <div className="animate-fade-slide-up rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8">
        <p className="tabular-nums text-xs font-semibold text-blue-700">
          মান: {toBnNumber(currentQ.points)} পয়েন্ট · উত্তর দেওয়া হয়েছে {toBnNumber(answeredCount)}/{toBnNumber(questions.length)}
        </p>
        <h1 className="font-display mt-3 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {currentQ.questionText}
        </h1>

        <div className="mt-6 space-y-3">
          {currentQ.options.map((opt, idx) => {
            const isChosen = selectedOpt === idx;
            return (
              <button
                key={`${currentQ.id}-${idx}`}
                type="button"
                onClick={() => handleSelectOption(currentQ.id, idx)}
                className={`flex min-h-[56px] w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isChosen
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    isChosen ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {OPTION_LABELS[idx]}
                </span>
                <span className="flex-1 text-base font-medium leading-snug">{opt}</span>
                {isChosen && <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />}
              </button>
            );
          })}
        </div>

        {/* Navigation Buttons */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={currentIndex === 0 || submitting}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>পূর্ববর্তী</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <span>পরবর্তী</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>কুইজ জমা দিন</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Question Step Selector */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {questions.map((q, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = typeof answers[q.id] === 'number';
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`tabular-nums flex h-10 w-10 items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
                isCurrent
                  ? 'bg-blue-600 text-white'
                  : isAnswered
                    ? 'border border-blue-200 bg-blue-50 text-blue-700'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {toBnNumber(idx + 1)}
            </button>
          );
        })}
      </div>

      <QuizAdInterstitial
        open={showPostAd}
        phase="after"
        adsterraRectEnabled={settings.ads.adsterraRectEnabled ?? true}
        adverticaEnabled={settings.ads.adverticaEnabled}
        onContinue={() => {
          setShowPostAd(false);
          navigate('result');
        }}
      />
    </div>
  );
};
