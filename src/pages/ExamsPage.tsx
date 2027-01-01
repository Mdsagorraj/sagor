import React, { useState } from 'react';
import { Clock, HelpCircle, Award, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { QuizAdInterstitial } from '../components/QuizAdInterstitial';
import { toBnNumber, formatBnDateTime } from '../utils/bengali';

export const ExamsPage: React.FC = () => {
  const { exams, categories, examHistory, firebaseUser, settings, setSelectedExamId, navigate, setLatestResult, showToast } = useApp();
  const [pendingExamId, setPendingExamId] = useState<string | null>(null);

  const getCategoryName = (catId: string) => {
    if (catId === 'all') return 'সকল বিষয়';
    return categories.find((c) => c.id === catId)?.nameBn || 'সাধারণ বিষয়';
  };

  const interstitialActive =
    Boolean(settings.ads.quizInterstitialEnabled ?? true) &&
    Boolean((settings.ads.adsterraRectEnabled ?? true) || settings.ads.adverticaEnabled);

  const handleStartExam = (examId: string) => {
    if (!firebaseUser) {
      showToast('অনলাইন পরীক্ষায় অংশ নিতে প্রথমে লগইন করুন।', 'info');
      navigate('auth');
      return;
    }
    if (interstitialActive) {
      setPendingExamId(examId);
      return;
    }
    setSelectedExamId(examId);
    navigate('exam-play');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">অনলাইন পরীক্ষা</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
          সময়ভিত্তিক পরীক্ষায় এলোমেলো ক্রমে প্রশ্ন আসবে। নির্ধারিত সময় শেষ হলে পরীক্ষাটি স্বয়ংক্রিয়ভাবে জমা হবে এবং সার্ভার থেকে ফলাফল মূল্যায়ন করা হবে।
        </p>
      </div>

      {exams.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <p className="text-base font-medium text-slate-700">বর্তমানে কোনো সক্রিয় পরীক্ষা নেই।</p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {exams.map((exam) => (
            <div
              key={exam.id}
              className="flex flex-col rounded-3xl border border-slate-200/90 bg-white p-6 transition-colors hover:border-blue-300"
            >
              <p className="text-xs font-semibold text-violet-700">
                {getCategoryName(exam.categoryId)}
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900">
                {exam.titleBn}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                {exam.descriptionBn}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="h-4 w-4 text-blue-600" />
                  {toBnNumber(exam.durationMinutes)} মিনিট
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <HelpCircle className="h-4 w-4 text-violet-600" />
                  {toBnNumber(exam.questionCount)}টি প্রশ্ন
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Award className="h-4 w-4 text-emerald-600" />
                  প্রতি সঠিক {toBnNumber(exam.pointsPerCorrect)} পয়েন্ট
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleStartExam(exam.id)}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95"
              >
                <span>পরীক্ষা শুরু করুন</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* User Exam History */}
      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-slate-900">আপনার পরীক্ষার ইতিহাস</h2>
        {!firebaseUser ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">আপনার পূর্ববর্তী পরীক্ষার ফলাফল দেখতে লগইন করুন।</p>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white"
            >
              লগইন করুন
            </button>
          </div>
        ) : examHistory.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">আপনি এখনো কোনো অনলাইন পরীক্ষায় অংশগ্রহণ করেননি।</p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">পরীক্ষার নাম</th>
                  <th className="px-5 py-3.5">তারিখ</th>
                  <th className="px-5 py-3.5">ফলাফল</th>
                  <th className="px-5 py-3.5">পয়েন্ট</th>
                  <th className="px-5 py-3.5 text-right">বিস্তারিত</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {examHistory.map((item) => (
                  <tr key={item.attemptId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {item.examTitleBn || item.categoryNameBn}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{formatBnDateTime(item.submittedAt)}</td>
                    <td className="tabular-nums px-5 py-3.5 font-semibold text-slate-800">
                      {toBnNumber(item.correctCount)}/{toBnNumber(item.totalQuestions)} ({toBnNumber(item.percentage)}%) ·{' '}
                      <span className={item.passed ? 'text-emerald-700' : 'text-rose-700'}>
                        {item.passed ? 'উত্তীর্ণ' : 'অনুত্তীর্ণ'}
                      </span>
                    </td>
                    <td className="tabular-nums px-5 py-3.5 font-semibold text-blue-700">
                      +{toBnNumber(item.pointsEarned)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setLatestResult(item);
                          navigate('result');
                        }}
                        className="text-sm font-semibold text-blue-600 hover:underline"
                      >
                        রিভিউ দেখুন
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <QuizAdInterstitial
        open={pendingExamId !== null}
        phase="before"
        adsterraRectEnabled={settings.ads.adsterraRectEnabled ?? true}
        adverticaEnabled={settings.ads.adverticaEnabled}
        onContinue={() => {
          const eid = pendingExamId;
          setPendingExamId(null);
          if (eid) {
            setSelectedExamId(eid);
            navigate('exam-play');
          }
        }}
        onClose={() => setPendingExamId(null)}
      />
    </div>
  );
};
