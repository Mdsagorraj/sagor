import React, { useState } from 'react';
import { Loader2, Mail, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';

export const ContactPage: React.FC = () => {
  const { settings, firebaseUser, showToast } = useApp();
  const [name, setName] = useState(firebaseUser?.displayName || '');
  const [email, setEmail] = useState(firebaseUser?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || subject.trim().length < 2 || message.trim().length < 10) {
      setError('অনুগ্রহ করে সকল তথ্য সঠিকভাবে পূরণ করুন (বার্তা কমপক্ষে ১০ অক্ষরের)।');
      return;
    }
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSent(true);
      setSubject('');
      setMessage('');
      showToast('আপনার বার্তা সফলভাবে পাঠানো হয়েছে।', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বার্তা পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-10">
        <h1 className="font-display text-3xl font-extrabold text-slate-900">যোগাযোগ করুন</h1>
        <p className="mt-2 text-sm text-slate-600">
          যেকোনো প্রশ্ন, পরামর্শ বা কারিগরি সহায়তার জন্য নিচের ফর্মটি পূরণ করুন অথবা ইমেইল করুন।
        </p>

        <div className="mt-5 flex items-center gap-2 text-sm font-medium text-blue-700">
          <Mail className="h-4 w-4" />
          <span>{settings.supportEmail}</span>
        </div>

        {sent ? (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h2 className="font-display mt-2 text-xl font-bold text-emerald-900">বার্তা সফলভাবে পাঠানো হয়েছে!</h2>
            <p className="mt-1 text-sm text-emerald-800">আমরা খুব শীঘ্রই আপনার সাথে যোগাযোগ করব।</p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-4 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white"
            >
              নতুন বার্তা পাঠান
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="mb-1.5 block text-sm font-medium text-slate-700">আপনার নাম</label>
                <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
              <div>
                <label htmlFor="c-email" className="mb-1.5 block text-sm font-medium text-slate-700">ইমেইল</label>
                <input id="c-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
              </div>
            </div>
            <div>
              <label htmlFor="c-subject" className="mb-1.5 block text-sm font-medium text-slate-700">বিষয়</label>
              <input id="c-subject" value={subject} onChange={(e) => setSubject(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-blue-500" />
            </div>
            <div>
              <label htmlFor="c-message" className="mb-1.5 block text-sm font-medium text-slate-700">বার্তা</label>
              <textarea id="c-message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} className="w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-blue-500" />
            </div>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              {sending && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>বার্তা পাঠান</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
