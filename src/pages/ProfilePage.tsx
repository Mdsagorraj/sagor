import React, { useState, useEffect } from 'react';
import { Loader2, LogOut, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { toBnNumber, formatBnDate } from '../utils/bengali';

export const ProfilePage: React.FC = () => {
  const { firebaseUser, userStats, refreshMe, logout, navigate, showToast } = useApp();
  const [displayName, setDisplayName] = useState(userStats?.displayName || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(userStats?.displayName || firebaseUser?.displayName || '');
  }, [firebaseUser?.displayName, userStats?.displayName]);

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold text-slate-900">প্রোফাইল দেখতে লগইন করুন</h1>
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      showToast('নাম কমপক্ষে ২ অক্ষরের হতে হবে।', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/me', {
        method: 'PUT',
        body: JSON.stringify({ displayName: displayName.trim() }),
      }, true);
      await refreshMe();
      showToast('প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'হালনাগাদ করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {userStats?.photoURL || firebaseUser.photoURL ? (
              <img
                src={userStats?.photoURL || firebaseUser.photoURL || ''}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="h-16 w-16 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 font-display text-2xl font-bold text-white">
                {(displayName || 'U').slice(0, 1)}
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                {userStats?.displayName || firebaseUser.displayName || 'শিক্ষার্থী'}
              </h1>
              <p className="text-sm text-slate-600">{firebaseUser.email}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                যুক্ত হয়েছেন: {formatBnDate(userStats?.createdAt)} · ভূমিকা: {userStats?.role === 'admin' ? 'অ্যাডমিন' : 'শিক্ষার্থী'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-4 w-4" />
            <span>লগআউট</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">মোট পয়েন্ট</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-blue-700">
              {toBnNumber(userStats?.totalPoints || 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">কুইজ</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
              {toBnNumber(userStats?.completedQuizzes || 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">পরীক্ষা</p>
            <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-slate-900">
              {toBnNumber(userStats?.completedExams || 0)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">তথ্য সম্পাদনা</h2>
          <div>
            <label htmlFor="profile-name" className="mb-1.5 block text-sm font-medium text-slate-700">
              প্রদর্শিত নাম
            </label>
            <input
              id="profile-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={100}
              required
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>সংরক্ষণ করুন</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('withdraw')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Wallet className="h-4 w-4" />
              <span>টাকা উত্তোলন</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('points-history')}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              পয়েন্ট ইতিহাস দেখুন
            </button>
            {userStats?.role === 'admin' && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>অ্যাডমিন প্যানেল</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
