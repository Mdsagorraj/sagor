import React from 'react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { navigate, settings, userStats } = useApp();

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white pb-20 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-display bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-2xl font-extrabold text-transparent"
            >
              {settings.siteName || 'QUIZ EARN'}
            </button>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              {settings.taglineBn || 'বাংলা ভাষায় ১১টি বিষয়ের ১০০টি লেভেলের কুইজ, সময়ভিত্তিক অনলাইন পরীক্ষা এবং সুরক্ষিত পয়েন্ট ভিত্তিক অনুশীলন প্ল্যাটফর্ম।'}
            </p>
            <p className="mt-3 text-xs text-slate-500">
              যোগাযোগ: {settings.supportEmail}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">প্ল্যাটফর্ম</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button type="button" onClick={() => navigate('categories')} className="hover:text-blue-700 hover:underline">
                  কুইজ ক্যাটাগরি
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('exams')} className="hover:text-blue-700 hover:underline">
                  অনলাইন পরীক্ষা
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('leaderboard')} className="hover:text-blue-700 hover:underline">
                  লিডারবোর্ড
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('dashboard')} className="hover:text-blue-700 hover:underline">
                  ইউজার ড্যাশবোর্ড
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('withdraw')} className="hover:text-blue-700 hover:underline">
                  টাকা উত্তোলন (bKash / Nagad / Rocket / Bank)
                </button>
              </li>
              {userStats?.role === 'admin' && (
                <li>
                  <button type="button" onClick={() => navigate('admin')} className="font-medium text-violet-700 hover:underline">
                    অ্যাডমিন প্যানেল
                  </button>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">সহায়তা ও নীতিমালা</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button type="button" onClick={() => navigate('contact')} className="hover:text-blue-700 hover:underline">
                  যোগাযোগ করুন
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('privacy')} className="hover:text-blue-700 hover:underline">
                  গোপনীয়তা নীতি (Privacy Policy)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('terms')} className="hover:text-blue-700 hover:underline">
                  শর্তাবলি (Terms &amp; Conditions)
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} QUIZ EARN · সর্বস্বত্ব সংরক্ষিত</p>
          <p>বিজ্ঞাপন দেখার বা ক্লিকের জন্য কোনো পয়েন্ট দেওয়া হয় না। উত্তোলন অনুরোধ অ্যাডমিন যাচাই করে পরিশোধ করেন।</p>
        </div>
      </div>
    </footer>
  );
};
