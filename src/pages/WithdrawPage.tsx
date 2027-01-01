import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Wallet,
  Smartphone,
  Building2,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Send,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { toBnNumber, formatBnDateTime } from '../utils/bengali';
import type { PaymentMethod, WithdrawalRequest, WithdrawalStatus } from '../types/quiz';

interface WithdrawalConfig {
  paymentFeaturesEnabled: boolean;
  pointsPerTaka: number;
  minWithdrawPoints: number;
  maxWithdrawPoints: number;
  enabledPaymentMethods: PaymentMethod[];
  withdrawNoticeBn: string;
}

const METHOD_META: Record<
  PaymentMethod,
  { label: string; sub: string; colorClass: string; activeClass: string; icon: 'mobile' | 'bank' }
> = {
  bkash: {
    label: 'বিকাশ (bKash)',
    sub: 'মোবাইল ব্যাংকিং',
    colorClass: 'text-[#C21060]',
    activeClass: 'border-[#E2136E] bg-[#FDF2F7] ring-2 ring-[#E2136E]/20',
    icon: 'mobile',
  },
  nagad: {
    label: 'নগদ (Nagad)',
    sub: 'মোবাইল ব্যাংকিং',
    colorClass: 'text-[#D9531E]',
    activeClass: 'border-[#F7941D] bg-[#FFF7ED] ring-2 ring-[#F7941D]/25',
    icon: 'mobile',
  },
  rocket: {
    label: 'রকেট (Rocket)',
    sub: 'ডাচ-বাংলা মোবাইল',
    colorClass: 'text-[#7A2B82]',
    activeClass: 'border-[#8C3494] bg-[#FAF3FB] ring-2 ring-[#8C3494]/20',
    icon: 'mobile',
  },
  bank: {
    label: 'ব্যাংক ট্রান্সফার',
    sub: 'যেকোনো ব্যাংক অ্যাকাউন্ট',
    colorClass: 'text-blue-700',
    activeClass: 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20',
    icon: 'bank',
  },
};

const STATUS_META: Record<
  WithdrawalStatus,
  { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  pending: { label: 'অপেক্ষমাণ', className: 'bg-amber-50 text-amber-800 border-amber-200', Icon: Clock },
  approved: { label: 'অনুমোদিত', className: 'bg-blue-50 text-blue-800 border-blue-200', Icon: CheckCircle2 },
  paid: { label: 'পরিশোধিত', className: 'bg-emerald-50 text-emerald-800 border-emerald-200', Icon: CheckCircle2 },
  rejected: { label: 'বাতিল (রিফান্ড)', className: 'bg-rose-50 text-rose-800 border-rose-200', Icon: XCircle },
};

export const WithdrawPage: React.FC = () => {
  const { firebaseUser, userStats, settings, refreshMe, navigate, showToast } = useApp();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [balancePoints, setBalancePoints] = useState<number>(userStats?.totalPoints || 0);
  const [config, setConfig] = useState<WithdrawalConfig>({
    paymentFeaturesEnabled: settings.points.paymentFeaturesEnabled,
    pointsPerTaka: settings.points.pointsPerTaka || 10,
    minWithdrawPoints: settings.points.minWithdrawPoints || 500,
    maxWithdrawPoints: settings.points.maxWithdrawPoints || 50000,
    enabledPaymentMethods: settings.points.enabledPaymentMethods?.length
      ? settings.points.enabledPaymentMethods
      : ['bkash', 'nagad', 'rocket', 'bank'],
    withdrawNoticeBn: settings.points.withdrawNoticeBn || '',
  });

  const [method, setMethod] = useState<PaymentMethod>('bkash');
  const [accountType, setAccountType] = useState<'personal' | 'agent'>('personal');
  const [accountNumber, setAccountNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [pointsInput, setPointsInput] = useState<string>('');
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<{
        withdrawals: WithdrawalRequest[];
        balancePoints: number;
        config: WithdrawalConfig;
      }>('/api/withdrawals', {}, true);
      setWithdrawals(data.withdrawals || []);
      setBalancePoints(data.balancePoints ?? 0);
      if (data.config) {
        setConfig(data.config);
        setMethod((prev) =>
          data.config.enabledPaymentMethods.includes(prev)
            ? prev
            : data.config.enabledPaymentMethods[0]
        );
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'উত্তোলন তথ্য লোড করা যায়নি।', 'error');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const parsedPoints = Number(pointsInput);
  const validPreviewPoints = Number.isInteger(parsedPoints) && parsedPoints > 0 ? parsedPoints : 0;
  const estimatedBdt = Math.round((validPreviewPoints / Math.max(1, config.pointsPerTaka)) * 100) / 100;
  const totalBalanceBdt = Math.round((balancePoints / Math.max(1, config.pointsPerTaka)) * 100) / 100;

  const totalPaidBdt = withdrawals
    .filter((w) => w.status === 'paid')
    .reduce((acc, w) => acc + (Number(w.amountBdt) || 0), 0);

  const pendingBdt = withdrawals
    .filter((w) => w.status === 'pending' || w.status === 'approved')
    .reduce((acc, w) => acc + (Number(w.amountBdt) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!config.paymentFeaturesEnabled) {
      setFormError('বর্তমানে টাকা উত্তোলন সুবিধা সাময়িকভাবে বন্ধ রয়েছে।');
      return;
    }

    const pts = Number(pointsInput);
    if (!Number.isInteger(pts) || pts < config.minWithdrawPoints || pts > config.maxWithdrawPoints) {
      setFormError(
        `ন্যূনতম ${toBnNumber(config.minWithdrawPoints)} থেকে সর্বোচ্চ ${toBnNumber(config.maxWithdrawPoints)} পয়েন্টের মধ্যে পূর্ণসংখ্যা লিখুন।`
      );
      return;
    }

    if (pts > balancePoints) {
      setFormError('আপনার অ্যাকাউন্টে পর্যাপ্ত পয়েন্ট নেই।');
      return;
    }

    if (method === 'bank') {
      if (bankName.trim().length < 2 || accountName.trim().length < 2 || accountNumber.replace(/[\s\-]/g, '').length < 6) {
        setFormError('ব্যাংকের নাম, অ্যাকাউন্টধারীর নাম ও সঠিক অ্যাকাউন্ট নম্বর দিন।');
        return;
      }
    } else {
      const cleaned = accountNumber.replace(/[\s\-]/g, '').trim();
      const normalized = cleaned.startsWith('+88')
        ? cleaned.slice(3)
        : cleaned.startsWith('88')
          ? cleaned.slice(2)
          : cleaned;
      if (!/^01[3-9]\d{8}$/.test(normalized)) {
        setFormError('সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload =
        method === 'bank'
          ? {
              method,
              pointsRequested: pts,
              bankName: bankName.trim(),
              accountName: accountName.trim(),
              accountNumber: accountNumber.trim(),
              branchName: branchName.trim(),
              routingNumber: routingNumber.trim(),
            }
          : {
              method,
              pointsRequested: pts,
              accountType,
              accountNumber: accountNumber.trim(),
            };

      const res = await apiRequest<{ withdrawal: WithdrawalRequest }>(
        '/api/withdrawals',
        { method: 'POST', body: JSON.stringify(payload) },
        true
      );

      setPointsInput('');
      setAccountNumber('');
      setBankName('');
      setAccountName('');
      setBranchName('');
      setRoutingNumber('');
      await Promise.all([loadData(), refreshMe()]);
      showToast(
        `আপনার ৳${toBnNumber(res.withdrawal.amountBdt)} উত্তোলনের অনুরোধ সফলভাবে জমা হয়েছে।`,
        'success'
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'অনুরোধ জমা দিতে সমস্যা হয়েছে।');
    } finally {
      setSubmitting(false);
    }
  };

  const applyPreset = (pts: number) => {
    setFormError('');
    setPointsInput(String(Math.floor(pts)));
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
        <p className="text-sm font-medium text-slate-600">ওয়ালেট ও উত্তোলন তথ্য লোড হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>ড্যাশবোর্ডে ফিরুন</span>
      </button>

      {/* Hero Wallet Strip */}
      <div className="mt-4 rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-violet-700 p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-blue-100">
              <Wallet className="h-5 w-5" />
              <span className="text-sm font-medium">আপনার বর্তমান ব্যালেন্স</span>
            </div>
            <p className="font-display tabular-nums mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
              ৳{toBnNumber(totalBalanceBdt)}
            </p>
            <p className="mt-1 text-sm text-blue-100">
              {toBnNumber(balancePoints)} পয়েন্ট · বিনিময় হার: {toBnNumber(config.pointsPerTaka)} পয়েন্ট = ৳১
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:min-w-[260px]">
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-100">অপেক্ষমাণ</p>
              <p className="font-display tabular-nums mt-1 text-xl font-bold">
                ৳{toBnNumber(Math.round(pendingBdt * 100) / 100)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
              <p className="text-xs text-blue-100">মোট উত্তোলিত</p>
              <p className="font-display tabular-nums mt-1 text-xl font-bold">
                ৳{toBnNumber(Math.round(totalPaidBdt * 100) / 100)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {!config.paymentFeaturesEnabled && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">টাকা উত্তোলন সুবিধা সাময়িকভাবে বন্ধ রয়েছে</p>
            <p className="mt-0.5 text-amber-800">অ্যাডমিন পুনরায় চালু করলে আপনি আবার অনুরোধ পাঠাতে পারবেন।</p>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Withdrawal Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 lg:col-span-7"
        >
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">টাকা উত্তোলন (Withdraw)</h1>
            <p className="mt-1 text-sm text-slate-600">
              সর্বনিম্ন {toBnNumber(config.minWithdrawPoints)} পয়েন্ট (৳
              {toBnNumber(Math.round((config.minWithdrawPoints / Math.max(1, config.pointsPerTaka)) * 100) / 100)}) থেকে সর্বোচ্চ{' '}
              {toBnNumber(config.maxWithdrawPoints)} পয়েন্ট পর্যন্ত উত্তোলন করা যাবে।
            </p>
          </div>

          {/* Method Selector */}
          <div>
            <label className="mb-2.5 block text-sm font-semibold text-slate-800">পেমেন্ট মাধ্যম নির্বাচন করুন</label>
            <div className="grid grid-cols-2 gap-3">
              {config.enabledPaymentMethods.map((m) => {
                const meta = METHOD_META[m];
                const isSelected = method === m;
                const Icon = meta.icon === 'bank' ? Building2 : Smartphone;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMethod(m);
                      setFormError('');
                    }}
                    className={`flex min-h-[68px] items-center gap-3 rounded-2xl border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      isSelected
                        ? meta.activeClass
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <Icon className={`h-6 w-6 shrink-0 ${isSelected ? meta.colorClass : 'text-slate-500'}`} />
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-bold ${isSelected ? 'text-slate-900' : 'text-slate-800'}`}>
                        {meta.label}
                      </p>
                      <p className="truncate text-xs text-slate-500">{meta.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Fields */}
          {method === 'bank' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="wd-bank-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  ব্যাংকের নাম *
                </label>
                <input
                  id="wd-bank-name"
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="যেমন: Dutch-Bangla Bank, Islami Bank, Sonali Bank"
                  maxLength={120}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="wd-account-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  অ্যাকাউন্টধারীর নাম *
                </label>
                <input
                  id="wd-account-name"
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="ব্যাংক হিসাব অনুযায়ী পূর্ণ নাম"
                  maxLength={120}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="wd-bank-acc" className="mb-1.5 block text-sm font-medium text-slate-700">
                  অ্যাকাউন্ট নম্বর *
                </label>
                <input
                  id="wd-bank-acc"
                  type="text"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="সঠিক ব্যাংক অ্যাকাউন্ট নম্বর"
                  maxLength={35}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label htmlFor="wd-branch" className="mb-1.5 block text-sm font-medium text-slate-700">
                  শাখার নাম (ঐচ্ছিক)
                </label>
                <input
                  id="wd-branch"
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="যেমন: মিরপুর শাখা"
                  maxLength={120}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label htmlFor="wd-routing" className="mb-1.5 block text-sm font-medium text-slate-700">
                  রাউটিং নম্বর (ঐচ্ছিক)
                </label>
                <input
                  id="wd-routing"
                  type="text"
                  inputMode="numeric"
                  value={routingNumber}
                  onChange={(e) => setRoutingNumber(e.target.value)}
                  placeholder="যেমন: 090261234"
                  maxLength={12}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 font-mono text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">অ্যাকাউন্টের ধরন</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAccountType('personal')}
                    className={`min-h-[42px] rounded-xl border text-sm font-semibold transition-colors ${
                      accountType === 'personal'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    পার্সোনাল (Personal)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAccountType('agent')}
                    className={`min-h-[42px] rounded-xl border text-sm font-semibold transition-colors ${
                      accountType === 'agent'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    এজেন্ট (Agent)
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="wd-mobile-num" className="mb-1.5 block text-sm font-medium text-slate-700">
                  {METHOD_META[method].label} নম্বর *
                </label>
                <input
                  id="wd-mobile-num"
                  type="tel"
                  inputMode="tel"
                  required
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  maxLength={16}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 font-mono text-sm tracking-wide text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            </div>
          )}

          {/* Points Input */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="wd-points" className="text-sm font-medium text-slate-700">
                উত্তোলনের পয়েন্ট *
              </label>
              <span className="tabular-nums text-xs font-semibold text-blue-700">
                প্রাপ্ত টাকা: ৳{toBnNumber(estimatedBdt)}
              </span>
            </div>
            <input
              id="wd-points"
              type="number"
              inputMode="numeric"
              min={config.minWithdrawPoints}
              max={config.maxWithdrawPoints}
              step={1}
              required
              value={pointsInput}
              onChange={(e) => {
                setPointsInput(e.target.value);
                setFormError('');
              }}
              placeholder={`সর্বনিম্ন ${config.minWithdrawPoints}`}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 tabular-nums text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset(config.minWithdrawPoints)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                সর্বনিম্ন ({toBnNumber(config.minWithdrawPoints)})
              </button>
              <button
                type="button"
                onClick={() => applyPreset(1000)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {toBnNumber(1000)} পয়েন্ট
              </button>
              <button
                type="button"
                onClick={() => applyPreset(2000)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {toBnNumber(2000)} পয়েন্ট
              </button>
              {balancePoints >= config.minWithdrawPoints && (
                <button
                  type="button"
                  onClick={() => applyPreset(Math.min(balancePoints, config.maxWithdrawPoints))}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  সর্বোচ্চ ({toBnNumber(Math.min(balancePoints, config.maxWithdrawPoints))})
                </button>
              )}
            </div>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !config.paymentFeaturesEnabled}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>উত্তোলনের অনুরোধ পাঠান</span>
          </button>
        </form>

        {/* Info Sidebar */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6">
            <h2 className="font-display text-xl font-bold text-slate-900">নিয়মাবলি ও তথ্য</h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600">
              <li>
                • <strong>ধাপ ১:</strong> অনুরোধ পাঠানোর সাথে সাথে নির্ধারিত পয়েন্ট আপনার ব্যালেন্স থেকে কাটা ও সংরক্ষিত হবে।
              </li>
              <li>
                • <strong>ধাপ ২:</strong> {config.withdrawNoticeBn || 'অ্যাডমিন অনুরোধটি অনুমোদন করে বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্টে টাকা পাঠাবেন।'} (বাতিল হলে সম্পূর্ণ পয়েন্ট ফেরত দেওয়া হবে।)
              </li>
              <li>
                • <strong>ধাপ ৩:</strong> পরবর্তী কুইজ বা অনলাইন পরীক্ষায় সঠিক উত্তর দিলে আবার নতুন পয়েন্ট ও টাকা আপনার অ্যাকাউন্টে যোগ হবে।
              </li>
              <li>
                • বিকাশ, নগদ ও রকেটের ক্ষেত্রে অবশ্যই সঠিক ১১ সংখ্যার মোবাইল নম্বর এবং ব্যাংকের ক্ষেত্রে নির্ভুল অ্যাকাউন্ট তথ্য দিন।
              </li>
              <li>
                • বিজ্ঞাপন দেখা বা ক্লিকের জন্য কোনো পয়েন্ট দেওয়া হয় না।
              </li>
            </ul>
          </div>

          <div className="rounded-3xl border border-blue-100 bg-blue-50/70 p-5 text-sm text-blue-900">
            <p className="font-semibold">আরও পয়েন্ট অর্জন করতে চান?</p>
            <p className="mt-1 text-blue-800">কুইজ ও অনলাইন পরীক্ষায় সঠিক উত্তর দিয়ে দ্রুত পয়েন্ট বাড়ান।</p>
            <button
              type="button"
              onClick={() => navigate('categories')}
              className="mt-3 inline-flex min-h-[40px] items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              কুইজ খেলুন
            </button>
          </div>
        </aside>
      </div>

      {/* Withdrawal History */}
      <section className="mt-10 rounded-3xl border border-slate-200/90 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-slate-900">আপনার উত্তোলনের ইতিহাস</h2>
          <button
            type="button"
            onClick={() => void Promise.all([loadData(), refreshMe()])}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>স্ট্যাটাস রিফ্রেশ</span>
          </button>
        </div>
        {withdrawals.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            আপনি এখনো কোনো টাকা উত্তোলনের অনুরোধ পাঠাননি।
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">মাধ্যম</th>
                  <th className="px-4 py-3">অ্যাকাউন্ট</th>
                  <th className="px-4 py-3">পয়েন্ট</th>
                  <th className="px-4 py-3">টাকা</th>
                  <th className="px-4 py-3">অবস্থা</th>
                  <th className="px-4 py-3">তারিখ / রেফারেন্স</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {withdrawals.map((w) => {
                  const st = STATUS_META[w.status] || STATUS_META.pending;
                  const StIcon = st.Icon;
                  const methodLabel = METHOD_META[w.method]?.label || w.method;
                  return (
                    <tr key={w.id}>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">{methodLabel}</td>
                      <td className="px-4 py-3.5 text-slate-700">
                        <div className="font-mono text-xs">{w.accountNumber}</div>
                        {w.method === 'bank' && w.bankName ? (
                          <div className="text-xs text-slate-500">{w.bankName}</div>
                        ) : w.accountType ? (
                          <div className="text-xs text-slate-500">
                            {w.accountType === 'personal' ? 'পার্সোনাল' : 'এজেন্ট'}
                          </div>
                        ) : null}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 font-medium text-slate-700">
                        {toBnNumber(w.pointsRequested)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 font-bold text-blue-700">
                        ৳{toBnNumber(w.amountBdt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.className}`}
                        >
                          <StIcon className="h-3.5 w-3.5" />
                          <span>{st.label}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <div>{formatBnDateTime(w.createdAt)}</div>
                        {w.transactionRef && (
                          <div className="mt-0.5 font-mono text-emerald-700">TrxID: {w.transactionRef}</div>
                        )}
                        {w.adminNote && (
                          <div className="mt-0.5 text-slate-500">নোট: {w.adminNote}</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
