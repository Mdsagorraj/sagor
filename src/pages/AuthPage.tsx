import React, { useState } from 'react';
import { Loader2, ShieldCheck, Layers, Trophy, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface AuthPageProps {
  gateTitle?: string;
  gateDescription?: string;
}

export const AuthPage: React.FC<AuthPageProps> = ({ gateTitle, gateDescription }) => {
  const { navigate, signInGoogle, firebaseUser, redirectAfterAuth, setRedirectAfterAuth } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showDomainHelper, setShowDomainHelper] = useState(false);
  const [copied, setCopied] = useState(false);

  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : '';

  if (firebaseUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">আপনি লগইন করা আছেন</h1>
          <p className="mt-2 text-sm text-slate-600">{firebaseUser.email}</p>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            ড্যাশবোর্ডে যান
          </button>
        </div>
      </div>
    );
  }

  const translateGoogleError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    setShowDomainHelper(msg.includes('auth/unauthorized-domain'));
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Google সাইন-ইন উইন্ডোটি বন্ধ করা হয়েছে। আবার চেষ্টা করুন।';
    }
    if (msg.includes('auth/popup-blocked')) {
      return 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।';
    }
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Firebase Console (sr-earn-pro)-এ Google Sign-In পদ্ধতিটি এখনো চালু করা হয়নি।';
    }
    if (msg.includes('auth/unauthorized-domain')) {
      return 'এই ডোমেইনটি Firebase Authentication Authorized Domains তালিকায় যুক্ত নেই।';
    }
    return msg.includes('শুধুমাত্র Google') ? msg : 'Google সাইন-ইন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
  };

  const handleCopyDomain = async () => {
    try {
      await navigator.clipboard.writeText(currentDomain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const handleGoogle = async () => {
    setError('');
    setShowDomainHelper(false);
    setSubmitting(true);
    try {
      await signInGoogle();
      const target = redirectAfterAuth || 'dashboard';
      setRedirectAfterAuth(null);
      navigate(target);
    } catch (err) {
      setError(translateGoogleError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:py-16">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-10">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="font-display mt-5 text-3xl font-extrabold text-slate-900">
            {gateTitle || 'Google দিয়ে প্রবেশ করুন'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {gateDescription ||
              'QUIZ EARN-এ কুইজ, ১০০টি লেভেল, সময়ভিত্তিক অনলাইন পরীক্ষা ও আপনার ব্যক্তিগত ড্যাশবোর্ড ব্যবহার করতে Gmail / Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।'}
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <p>{error}</p>
            {showDomainHelper && currentDomain && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-rose-200/80 bg-white p-2.5 text-xs text-slate-700">
                <p className="font-medium text-slate-900">Firebase Console (sr-earn-pro) → Authentication → Settings → Authorized domains-এ নিচের ডোমেইনটি যোগ করুন:</p>
                <div className="flex items-center justify-between gap-2">
                  <code className="min-w-0 truncate rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-800">
                    {currentDomain}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyDomain()}
                    className="shrink-0 rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                  >
                    {copied ? 'কপি হয়েছে' : 'কপি করুন'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="mt-7 inline-flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-slate-900 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          ) : (
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          )}
          <span>{submitting ? 'সাইন-ইন হচ্ছে...' : 'Continue with Google'}</span>
        </button>

        <div className="mt-7 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 text-sm text-slate-600 sm:grid-cols-3">
          <div className="flex items-center gap-2 sm:flex-col sm:text-center">
            <Layers className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="text-xs font-medium">১–১০০ লেভেল অগ্রগতি সংরক্ষণ</span>
          </div>
          <div className="flex items-center gap-2 sm:flex-col sm:text-center">
            <Clock className="h-4 w-4 shrink-0 text-violet-600" />
            <span className="text-xs font-medium">সময়ভিত্তিক অনলাইন পরীক্ষা</span>
          </div>
          <div className="flex items-center gap-2 sm:flex-col sm:text-center">
            <Trophy className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="text-xs font-medium">সুরক্ষিত পয়েন্ট ও র‍্যাংকিং</span>
          </div>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">
          সাইন-ইন করার মাধ্যমে আপনি আমাদের{' '}
          <button type="button" onClick={() => navigate('terms')} className="font-medium text-blue-700 hover:underline">
            শর্তাবলি
          </button>{' '}
          ও{' '}
          <button type="button" onClick={() => navigate('privacy')} className="font-medium text-blue-700 hover:underline">
            গোপনীয়তা নীতি
          </button>
          -তে সম্মতি প্রদান করছেন।
        </p>
      </div>
    </div>
  );
};
