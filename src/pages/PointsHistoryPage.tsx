import React from 'react';
import { Award, ArrowLeft, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { toBnNumber, formatBnDateTime } from '../utils/bengali';

export const PointsHistoryPage: React.FC = () => {
  const { firebaseUser, userStats, pointsHistory, navigate } = useApp();

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">পয়েন্ট ইতিহাস দেখতে লগইন করুন</h1>
          <button
            type="button"
            onClick={() => navigate('auth')}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
          >
            লগইন করুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>ড্যাশবোর্ড</span>
      </button>

      <div className="mt-4 flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">পয়েন্ট ইতিহাস</h1>
          <p className="mt-1 text-sm text-slate-600">
            সার্ভার থেকে অর্জিত সকল পয়েন্টের অপরিবর্তনীয় হিসাব।
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs font-medium text-slate-500">বর্তমান মোট পয়েন্ট</p>
          <p className="font-display tabular-nums text-3xl font-extrabold text-blue-700">
            {toBnNumber(userStats?.totalPoints || 0)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5 text-sm text-emerald-900 sm:flex-row sm:items-center">
        <span>আপনার অর্জিত পয়েন্ট দিয়ে বিকাশ, নগদ, রকেট অথবা ব্যাংক অ্যাকাউন্টে টাকা উত্তোলনের অনুরোধ পাঠাতে পারেন।</span>
        <button
          type="button"
          onClick={() => navigate('withdraw')}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
        >
          <Wallet className="h-3.5 w-3.5" />
          <span>টাকা উত্তোলন</span>
        </button>
      </div>

      {pointsHistory.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-12 text-center">
          <Award className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="font-display mt-3 text-xl font-bold text-slate-900">কোনো পয়েন্ট রেকর্ড নেই</h2>
          <p className="mt-1 text-sm text-slate-600">কুইজ বা পরীক্ষায় সঠিক উত্তর দিয়ে পয়েন্ট অর্জন করুন।</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-3xl border border-slate-200/90 bg-white">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3.5">বিবরণ</th>
                <th className="px-5 py-3.5">ধরন</th>
                <th className="px-5 py-3.5">সময়</th>
                <th className="px-5 py-3.5 text-right">পয়েন্ট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pointsHistory.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{item.titleBn}</td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {item.sourceType === 'quiz'
                      ? 'কুইজ'
                      : item.sourceType === 'exam'
                        ? 'পরীক্ষা'
                        : item.sourceType === 'withdrawal'
                          ? 'উত্তোলন'
                          : item.sourceType === 'withdrawal_refund'
                            ? 'রিফান্ড'
                            : 'সমন্বয়'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{formatBnDateTime(item.createdAt)}</td>
                  <td className={`tabular-nums px-5 py-3.5 text-right font-bold ${item.points >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {item.points >= 0 ? '+' : ''}{toBnNumber(item.points)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
