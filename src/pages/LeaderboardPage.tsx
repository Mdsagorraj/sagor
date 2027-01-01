import React, { useState, useEffect } from 'react';
import { Trophy, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { AdverticaBanner, AdsterraBanner728x90 } from '../components/AdsModule';
import { toBnNumber } from '../utils/bengali';
import type { LeaderboardEntry } from '../types/quiz';

export const LeaderboardPage: React.FC = () => {
  const { firebaseUser, settings, navigate } = useApp();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest<{ entries: LeaderboardEntry[] }>('/api/leaderboard');
        if (active) setEntries(data.entries || []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'লিডারবোর্ড লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">লিডারবোর্ড</h1>
          <p className="mt-1 text-sm text-slate-600">
            সার্ভার-যাচাইকৃত পয়েন্টের ভিত্তিতে শীর্ষ ৫০ জন শিক্ষার্থীর তালিকা।
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('categories')}
          className="inline-flex min-h-[42px] items-center rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          কুইজ খেলে র‍্যাংক বাড়ান
        </button>
      </div>

      {settings.ads.showOnLeaderboard && (
        <div className="mt-6 space-y-4">
          <AdsterraBanner728x90 enabled={settings.ads.adsterraBannerEnabled ?? true} />
          <AdverticaBanner enabled={settings.ads.adverticaEnabled} />
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          <span>লিডারবোর্ড লোড হচ্ছে...</span>
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
          {error}
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-12 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="font-display mt-3 text-xl font-bold text-slate-900">এখনো কোনো স্কোর রেকর্ড নেই</h2>
          <p className="mt-1.5 text-sm text-slate-600">
            প্রথম কুইজ সম্পন্ন করে লিডারবোর্ডের শীর্ষ স্থানটি দখল করুন!
          </p>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-slate-200/90 bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-4">ক্রম</th>
                <th className="px-5 py-4">শিক্ষার্থী</th>
                <th className="px-5 py-4">সম্পন্ন কুইজ</th>
                <th className="px-5 py-4">সর্বোচ্চ লেভেল</th>
                <th className="px-5 py-4 text-right">মোট পয়েন্ট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry, idx) => {
                const isMe = firebaseUser?.uid === entry.uid;
                const rank = idx + 1;
                return (
                  <tr
                    key={entry.uid}
                    className={isMe ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'}
                  >
                    <td className="tabular-nums px-5 py-4 font-display text-base font-extrabold text-slate-900">
                      {rank === 1 ? '১ (স্বর্ণ)' : rank === 2 ? '২ (রৌপ্য)' : rank === 3 ? '৩ (ব্রোঞ্জ)' : toBnNumber(rank)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {entry.photoURL ? (
                          <img
                            src={entry.photoURL}
                            alt={entry.displayName}
                            referrerPolicy="no-referrer"
                            className="h-9 w-9 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-sm font-bold text-white">
                            {entry.displayName.slice(0, 1)}
                          </div>
                        )}
                        <span className="font-semibold text-slate-900">
                          {entry.displayName} {isMe && <span className="text-xs font-normal text-blue-700">(আপনি)</span>}
                        </span>
                      </div>
                    </td>
                    <td className="tabular-nums px-5 py-4 text-slate-600">
                      {toBnNumber(entry.completedQuizzes)}টি
                    </td>
                    <td className="tabular-nums px-5 py-4 text-slate-600">
                      লেভেল {toBnNumber(entry.highestLevel)}
                    </td>
                    <td className="tabular-nums px-5 py-4 text-right font-display text-lg font-extrabold text-blue-700">
                      {toBnNumber(entry.totalPoints)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
