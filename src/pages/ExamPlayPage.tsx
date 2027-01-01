import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Clock, Loader2, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { QuizAdInterstitial } from '../components/QuizAdInterstitial';
import { formatTimer, toBnNumber } from '../utils/bengali';
import type { ExamConfig, QuizQuestionPublic, QuizSubmissionResult, UserStats } from '../types/quiz';

const OPTION_LABELS = ['ক', 'খ', 'গ', 'ঘ'];

export const ExamPlayPage: React.FC = () => {
  const { selectedExamId, firebaseUser, settings, navigate, setLatestResult, refreshMe, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [exam, setExam] = useState<ExamConfig | null>(null);
  const [questions, setQuestions] = useState<QuizQuestionPublic[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showPostAd, setShowPostAd] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef<Record<string, number>>({});
  answersRef.current = answers;

  const submitExam = useCallback(
    async (autoSubmitted = false) => {
      if (submittedRef.current || !sessionId) return;
      submittedRef.current = true;
      setSubmitting(true);
      setError('');

      try {
        const data = await apiRequest<{ result: QuizSubmissionResult; user: UserStats }>(
          '/api/exams/submit',
          {
            method: 'POST',
            body: JSON.stringify({
              sessionId,
              answers: answersRef.current,
              autoSubmitted,
            }),
          },
          true
        );
        if (autoSubmitted) {
          showToast('সময় শেষ হওয়ায় আপনার পরীক্ষা স্বয়ংক্রিয়ভাবে জমা হয়েছে।', 'info');
        }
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
        submittedRef.current = false;
        const msg = err instanceof Error ? err.message : 'পরীক্ষা জমা দিতে সমস্যা হয়েছে।';
        setError(msg);
        showToast(msg, 'error');
      } finally {
        setSubmitting(false);
      }
    },
    [navigate, refreshMe, sessionId, setLatestResult, settings.ads.adsterraRectEnabled, settings.ads.adverticaEnabled, settings.ads.quizInterstitialEnabled, showToast]
  );

  useEffect(() => {
    let active = true;
    const startExam = async () => {
      if (!firebaseUser) {
        navigate('auth');
        return;
      }
      if (!selectedExamId) {
        navigate('exams');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<{
          sessionId: string;
          exam: ExamConfig;
          durationSeconds: number;
          questions: QuizQuestionPublic[];
        }>(
          '/api/exams/start',
          {
            method: 'POST',
            body: JSON.stringify({ examId: selectedExamId }),
          },
          true
        );
        if (!active) return;
        setSessionId(data.sessionId);
        setExam(data.exam);
        setQuestions(data.questions || []);
        setRemainingSeconds(data.durationSeconds);
        submittedRef.current = false;
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'পরীক্ষা শুরু করতে সমস্যা হয়েছে।');
      } finally {
        if (active) setLoading(false);
      }
    };
    startExam();
    return () => {
      active = false;
    };
  }, [firebaseUser, navigate, selectedExamId]);

  useEffect(() => {
    if (loading || !sessionId || questions.length === 0) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          void submitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loading, questions.length, sessionId, submitExam]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-600">পরীক্ষার প্রশ্নপত্র প্রস্তুত হচ্ছে...</p>
      </div>
    );
  }

  if (error && questions.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="font-display mt-3 text-xl font-bold text-slate-900">পরীক্ষা চালু করা যায়নি</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => navigate('exams')}
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            পরীক্ষার তালিকায় ফিরুন
          </button>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  if (!currentQ) return null;

  const isLowTime = remainingSeconds <= 60;
  const answeredCount = Object.keys(answers).length;
  const isLast = currentIndex === questions.length - 1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Sticky Exam Status Strip */}
      <div className="sticky top-14 z-30 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md lg:top-16">
        <div className="min-w-0">
          <h1 className="truncate font-display text-lg font-bold text-slate-900">
            {exam?.titleBn}
          </h1>
          <p className="tabular-nums text-xs text-slate-500">
            প্রশ্ন {toBnNumber(currentIndex + 1)}/{toBnNumber(questions.length)} · উত্তর দেওয়া হয়েছে {toBnNumber(answeredCount)}টি
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`tabular-nums inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-sm font-bold ${
              isLowTime ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatTimer(remainingSeconds)}</span>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitExam(false)}
            className="min-h-[40px] rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            জমা দিন
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Question Area */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:col-span-8">
          <p className="tabular-nums text-xs font-semibold text-violet-700">
            প্রশ্ন নম্বর {toBnNumber(currentIndex + 1)}
          </p>
          <h2 className="font-display mt-2 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
            {currentQ.questionText}
          </h2>

          <div className="mt-6 space-y-3">
            {currentQ.options.map((opt, idx) => {
              const isChosen = answers[currentQ.id] === idx;
              return (
                <button
                  key={`${currentQ.id}-${idx}`}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                  className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    isChosen
                      ? 'border-blue-600 bg-blue-50/70 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                      isChosen ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {OPTION_LABELS[idx]}
                  </span>
                  <span className="flex-1 text-base font-medium">{opt}</span>
                  {isChosen && <CheckCircle2 className="h-5 w-5 shrink-0 text-blue-600" />}
                </button>
              );
            })}
          </div>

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
                onClick={() => void submitExam(false)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>চূড়ান্ত জমা দিন</span>
              </button>
            )}
          </div>
        </div>

        {/* Question Palette */}
        <aside className="rounded-3xl border border-slate-200/90 bg-white p-5 lg:col-span-4 lg:self-start">
          <h3 className="text-sm font-semibold text-slate-900">প্রশ্ন নেভিগেটর</h3>
          <p className="mt-1 text-xs text-slate-500">যেকোনো প্রশ্নে সরাসরি যেতে নম্বরে ক্লিক করুন।</p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = typeof answers[q.id] === 'number';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`tabular-nums flex h-10 w-full items-center justify-center rounded-xl text-sm font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-blue-600 text-white'
                      : isAnswered
                        ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {toBnNumber(idx + 1)}
                </button>
              );
            })}
          </div>
          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <p className="tabular-nums">উত্তর দেওয়া হয়েছে: {toBnNumber(answeredCount)}টি</p>
            <p className="tabular-nums">বাকি আছে: {toBnNumber(questions.length - answeredCount)}টি</p>
          </div>
        </aside>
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
