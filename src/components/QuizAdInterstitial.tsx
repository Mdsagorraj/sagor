import React, { useState, useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { AdsterraBanner300x250, AdverticaBanner } from './AdsModule';
import { toBnNumber } from '../utils/bengali';

interface QuizAdInterstitialProps {
  open: boolean;
  phase: 'before' | 'after';
  adsterraRectEnabled?: boolean;
  adverticaEnabled?: boolean;
  countdownSeconds?: number;
  onContinue: () => void;
  onClose?: () => void;
}

/**
 * Policy-safe sponsored transition interstitial shown BEFORE starting a quiz
 * and AFTER submitting a quiz/exam. Users are never rewarded for viewing or
 * clicking ads, and can always continue after the brief countdown.
 */
export const QuizAdInterstitial: React.FC<QuizAdInterstitialProps> = ({
  open,
  phase,
  adsterraRectEnabled = true,
  adverticaEnabled = true,
  countdownSeconds = 3,
  onContinue,
  onClose,
}) => {
  const [remaining, setRemaining] = useState(countdownSeconds);

  useEffect(() => {
    if (!open) return;
    setRemaining(countdownSeconds);
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, countdownSeconds]);

  if (!open) return null;

  const isBefore = phase === 'before';
  const heading = isBefore ? 'আপনার কুইজ প্রস্তুত হচ্ছে' : 'আপনার ফলাফল প্রস্তুত হয়েছে';
  const subtext = isBefore
    ? 'নিচের স্পন্সরড বার্তাটি দেখুন এবং কয়েক সেকেন্ড পর কুইজ শুরু করুন।'
    : 'সার্ভার থেকে উত্তর যাচাই সম্পন্ন হয়েছে। এখন আপনার ফলাফল দেখুন।';
  const buttonLabel = isBefore ? 'কুইজ শুরু করুন' : 'ফলাফল দেখুন';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quiz-ad-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
    >
      <div className="animate-fade-slide-up relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-blue-700">স্পন্সরড বিরতি</p>
            <h2 id="quiz-ad-title" className="font-display mt-0.5 text-xl font-bold text-slate-900">
              {heading}
            </h2>
          </div>
          {onClose && remaining === 0 && (
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{subtext}</p>

        <div className="mt-4 space-y-3">
          {adsterraRectEnabled && <AdsterraBanner300x250 enabled={adsterraRectEnabled} />}
          {!adsterraRectEnabled && adverticaEnabled && (
            <AdverticaBanner enabled={adverticaEnabled} />
          )}
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={remaining > 0}
            onClick={onContinue}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {remaining > 0 ? (
              <span className="tabular-nums">অপেক্ষা করুন ({toBnNumber(remaining)} সেকেন্ড)...</span>
            ) : (
              <>
                <span>{buttonLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
          <p className="text-center text-[11px] text-slate-400">
            বিজ্ঞাপন দেখা বা ক্লিকের জন্য কোনো পয়েন্ট দেওয়া হয় না।
          </p>
        </div>
      </div>
    </div>
  );
};
