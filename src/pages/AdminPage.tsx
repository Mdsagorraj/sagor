import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Loader2, Plus, Trash2, Edit3, ShieldAlert, Save, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../services/apiClient';
import { StartIoAdSlot } from '../components/AdsModule';
import { toBnNumber, formatBnDateTime } from '../utils/bengali';
import type {
  QuizCategory,
  QuizQuestionAdmin,
  ExamConfig,
  UserStats,
  QuizSubmissionResult,
  ContactMessage,
  SiteSettings,
  WithdrawalRequest,
  WithdrawalStatus,
  PaymentMethod,
} from '../types/quiz';

type AdminTab = 'questions' | 'categories' | 'exams' | 'withdrawals' | 'users' | 'results' | 'ads' | 'settings' | 'messages';

export const AdminPage: React.FC = () => {
  const { firebaseUser, navigate, showToast, refreshBootstrap } = useApp();
  const [tab, setTab] = useState<AdminTab>('questions');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionAdmin[]>([]);
  const [exams, setExams] = useState<ExamConfig[]>([]);
  const [users, setUsers] = useState<UserStats[]>([]);
  const [quizResults, setQuizResults] = useState<QuizSubmissionResult[]>([]);
  const [examResults, setExamResults] = useState<QuizSubmissionResult[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [wdSummary, setWdSummary] = useState({
    pendingCount: 0,
    pendingBdt: 0,
    approvedCount: 0,
    approvedBdt: 0,
    paidCount: 0,
    paidBdt: 0,
    rejectedCount: 0,
    refundedPoints: 0,
  });
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [wdFilter, setWdFilter] = useState<'all' | WithdrawalStatus>('all');
  const [wdTxRefs, setWdTxRefs] = useState<Record<string, string>>({});
  const [wdNotes, setWdNotes] = useState<Record<string, string>>({});
  const initialTabPickedRef = useRef(false);

  // Question form
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qCat, setQCat] = useState('general-knowledge');
  const [qLevel, setQLevel] = useState(1);
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qPoints, setQPoints] = useState(10);

  // Category form
  const [catId, setCatId] = useState('');
  const [catNameBn, setCatNameBn] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Exam form
  const [examTitle, setExamTitle] = useState('');
  const [examDesc, setExamDesc] = useState('');
  const [examCat, setExamCat] = useState('all');
  const [examDuration, setExamDuration] = useState(10);
  const [examCount, setExamCount] = useState(10);
  const [examPass, setExamPass] = useState(60);
  const [examPoints, setExamPoints] = useState(15);

  // User points adjust
  const [adjustUid, setAdjustUid] = useState('');
  const [adjustDelta, setAdjustDelta] = useState(10);
  const [adjustReason, setAdjustReason] = useState('বিশেষ পুরস্কার সমন্বয়');

  const [saving, setSaving] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!firebaseUser) {
      setLoading(false);
      setError('অ্যাডমিন প্যানেলে প্রবেশ করতে লগইন করুন।');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest<{
        categories: QuizCategory[];
        questions: QuizQuestionAdmin[];
        exams: ExamConfig[];
        users: UserStats[];
        quizResults: QuizSubmissionResult[];
        examResults: QuizSubmissionResult[];
        withdrawals?: WithdrawalRequest[];
        withdrawalSummary?: {
          pendingCount: number;
          pendingBdt: number;
          approvedCount: number;
          approvedBdt: number;
          paidCount: number;
          paidBdt: number;
          rejectedCount: number;
          refundedPoints: number;
        };
        contactMessages: ContactMessage[];
        settings: SiteSettings;
      }>('/api/admin/overview', {}, true);

      setCategories(data.categories || []);
      setQuestions(data.questions || []);
      setExams(data.exams || []);
      setUsers(data.users || []);
      setQuizResults(data.quizResults || []);
      setExamResults(data.examResults || []);
      const wdList = data.withdrawals || [];
      setWithdrawals(wdList);
      if (data.withdrawalSummary) {
        setWdSummary(data.withdrawalSummary);
      }
      if (!initialTabPickedRef.current && wdList.some((w) => w.status === 'pending')) {
        setTab('withdrawals');
      }
      initialTabPickedRef.current = true;
      setMessages(data.contactMessages || []);
      setSettings(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'অ্যাডমিন অনুমতি যাচাই করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const resetQForm = () => {
    setEditingQId(null);
    setQCat(categories[0]?.id || 'general-knowledge');
    setQLevel(1);
    setQText('');
    setQOpts(['', '', '', '']);
    setQCorrect(0);
    setQExplanation('');
    setQPoints(10);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qText.trim().length < 5 || qOpts.some((o) => !o.trim())) {
      showToast('প্রশ্ন ও ৪টি অপশন সঠিকভাবে পূরণ করুন।', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        categoryId: qCat,
        level: Number(qLevel),
        questionText: qText.trim(),
        options: qOpts.map((o) => o.trim()),
        correctIndex: Number(qCorrect),
        explanation: qExplanation.trim(),
        points: Number(qPoints),
      };
      if (editingQId) {
        await apiRequest(`/api/admin/questions/${editingQId}`, { method: 'PUT', body: JSON.stringify(payload) }, true);
        showToast('প্রশ্ন সফলভাবে হালনাগাদ হয়েছে।', 'success');
      } else {
        await apiRequest('/api/admin/questions', { method: 'POST', body: JSON.stringify(payload) }, true);
        showToast('নতুন প্রশ্ন যুক্ত করা হয়েছে।', 'success');
      }
      resetQForm();
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'প্রশ্ন সংরক্ষণ করা যায়নি।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    try {
      await apiRequest(`/api/admin/questions/${id}`, { method: 'DELETE' }, true);
      showToast('প্রশ্নটি মুছে ফেলা হয়েছে।', 'info');
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catId.trim() || !catNameBn.trim()) {
      showToast('ক্যাটাগরির ইংরেজি আইডি ও বাংলা নাম দিন।', 'error');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ id: catId.trim(), nameBn: catNameBn.trim(), descriptionBn: catDesc.trim() }),
      }, true);
      setCatId('');
      setCatNameBn('');
      setCatDesc('');
      showToast('নতুন ক্যাটাগরি যুক্ত হয়েছে।', 'success');
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ক্যাটাগরি যোগ করা যায়নি।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleCategory = async (cat: QuizCategory) => {
    try {
      await apiRequest(`/api/admin/categories/${cat.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !cat.isActive }),
      }, true);
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপডেট করা যায়নি।', 'error');
    }
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/admin/exams', {
        method: 'POST',
        body: JSON.stringify({
          titleBn: examTitle.trim(),
          descriptionBn: examDesc.trim(),
          categoryId: examCat,
          durationMinutes: Number(examDuration),
          questionCount: Number(examCount),
          passPercentage: Number(examPass),
          pointsPerCorrect: Number(examPoints),
        }),
      }, true);
      setExamTitle('');
      setExamDesc('');
      showToast('নতুন অনলাইন পরীক্ষা তৈরি হয়েছে।', 'success');
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'পরীক্ষা তৈরি করা যায়নি।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    try {
      await apiRequest(`/api/admin/exams/${id}`, { method: 'DELETE' }, true);
      showToast('পরীক্ষাটি মুছে ফেলা হয়েছে।', 'info');
      await loadOverview();
      await refreshBootstrap();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'মুছে ফেলা যায়নি।', 'error');
    }
  };

  const handleAdjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustUid) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/users/${adjustUid}/adjust-points`, {
        method: 'POST',
        body: JSON.stringify({ delta: Number(adjustDelta), reason: adjustReason.trim() }),
      }, true);
      showToast('পয়েন্ট সফলভাবে সমন্বয় হয়েছে।', 'success');
      setAdjustUid('');
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'পয়েন্ট সমন্বয় ব্যর্থ হয়েছে।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewWithdrawal = async (id: string, status: 'approved' | 'paid' | 'rejected') => {
    setSaving(true);
    try {
      await apiRequest(`/api/admin/withdrawals/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          transactionRef: (wdTxRefs[id] || '').trim(),
          adminNote: (wdNotes[id] || '').trim(),
        }),
      }, true);
      showToast(
        status === 'paid'
          ? 'টাকা পরিশোধিত হিসেবে সংরক্ষিত হয়েছে।'
          : status === 'approved'
            ? 'অনুরোধটি অনুমোদিত হয়েছে (টাকা পাঠিয়ে "টাকা পরিশোধিত" ক্লিক করুন)।'
            : 'অনুরোধটি বাতিল হয়েছে এবং পয়েন্ট ব্যবহারকারীর অ্যাকাউন্টে ফেরত দেওয়া হয়েছে।',
        'success'
      );
      await loadOverview();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'আপডেট করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (next: SiteSettings) => {
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: SiteSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(next),
      }, true);
      setSettings(res.settings);
      await refreshBootstrap();
      showToast('সেটিংস সফলভাবে সংরক্ষণ করা হয়েছে।', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'সেটিংস সংরক্ষণ করা যায়নি।', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        <span>অ্যাডমিন অনুমতি যাচাই করা হচ্ছে...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h1 className="font-display mt-3 text-2xl font-bold text-slate-900">প্রবেশাধিকার সংরক্ষিত</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <p className="mt-3 text-xs text-slate-500">
            নিরাপত্তা নীতিমালা অনুযায়ী শুধুমাত্র যাচাইকৃত অ্যাডমিন অ্যাকাউন্ট (যেমন: <code>mdsagorraj2002@gmail.com</code>) এই প্যানেলে প্রবেশ করতে পারবেন।
          </p>
          <button
            type="button"
            onClick={() => navigate(firebaseUser ? 'dashboard' : 'auth')}
            className="mt-6 inline-flex min-h-[44px] items-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white"
          >
            {firebaseUser ? 'ড্যাশবোর্ডে ফিরুন' : 'লগইন করুন'}
          </button>
        </div>
      </div>
    );
  }

  const pendingWithdrawalsCount = withdrawals.filter((w) => w.status === 'pending').length;

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'withdrawals', label: `উত্তোলন (${toBnNumber(pendingWithdrawalsCount)})` },
    { id: 'questions', label: `প্রশ্নাবলি (${toBnNumber(questions.length)})` },
    { id: 'categories', label: 'ক্যাটাগরি' },
    { id: 'exams', label: 'পরীক্ষা' },
    { id: 'users', label: `ব্যবহারকারী (${toBnNumber(users.length)})` },
    { id: 'results', label: 'ফলাফল' },
    { id: 'ads', label: 'বিজ্ঞাপন' },
    { id: 'settings', label: 'সেটিংস' },
    { id: 'messages', label: `বার্তা (${toBnNumber(messages.length)})` },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <p className="text-xs font-semibold text-violet-700">সুরক্ষিত সার্ভার-যাচাইকৃত প্যানেল</p>
        <h1 className="font-display mt-0.5 text-3xl font-extrabold text-slate-900">অ্যাডমিন ড্যাশবোর্ড</h1>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] whitespace-nowrap rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              tab === t.id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* WITHDRAWALS TAB */}
      {tab === 'withdrawals' && (
        <div className="mt-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">উত্তোলন অনুরোধ ব্যবস্থাপনা</h2>
              <p className="mt-1 text-xs text-slate-600">
                অনুরোধ পাঠালেই ব্যবহারকারীর পয়েন্ট কাটা হয় → আপনি অনুমোদন ও টাকা পরিশোধ করবেন → পরবর্তী কুইজ/পরীক্ষায় ব্যবহারকারী আবার নতুন পয়েন্ট পাবেন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>রিফ্রেশ</span>
            </button>
          </div>

          {/* Payout Summary Strip */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-medium text-amber-800">অপেক্ষমাণ অনুরোধ</p>
              <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-amber-900">
                ৳{toBnNumber(wdSummary.pendingBdt)}
              </p>
              <p className="tabular-nums text-[11px] text-amber-700">{toBnNumber(wdSummary.pendingCount)}টি অনুরোধ</p>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
              <p className="text-xs font-medium text-blue-800">অনুমোদিত (পেমেন্ট বাকি)</p>
              <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-blue-900">
                ৳{toBnNumber(wdSummary.approvedBdt)}
              </p>
              <p className="tabular-nums text-[11px] text-blue-700">{toBnNumber(wdSummary.approvedCount)}টি অনুরোধ</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-xs font-medium text-emerald-800">মোট পরিশোধিত</p>
              <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-emerald-900">
                ৳{toBnNumber(wdSummary.paidBdt)}
              </p>
              <p className="tabular-nums text-[11px] text-emerald-700">{toBnNumber(wdSummary.paidCount)}টি পরিশোধ</p>
            </div>
            <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
              <p className="text-xs font-medium text-rose-800">বাতিল ও রিফান্ড</p>
              <p className="font-display tabular-nums mt-1 text-2xl font-extrabold text-rose-900">
                {toBnNumber(wdSummary.refundedPoints)}
              </p>
              <p className="tabular-nums text-[11px] text-rose-700">{toBnNumber(wdSummary.rejectedCount)}টি বাতিল (পয়েন্ট ফেরত)</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'pending', 'approved', 'paid', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setWdFilter(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                  wdFilter === st ? 'bg-blue-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st === 'all' ? 'সব' : st === 'pending' ? 'অপেক্ষমাণ' : st === 'approved' ? 'অনুমোদিত' : st === 'paid' ? 'পরিশোধিত' : 'বাতিল'}
              </button>
            ))}
          </div>

          {withdrawals.filter((w) => wdFilter === 'all' || w.status === wdFilter).length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              এই তালিকায় কোনো উত্তোলন অনুরোধ নেই।
            </div>
          ) : (
            <div className="space-y-4">
              {withdrawals
                .filter((w) => wdFilter === 'all' || w.status === wdFilter)
                .map((w) => {
                  const methodLabel =
                    w.method === 'bkash' ? 'বিকাশ (bKash)' :
                    w.method === 'nagad' ? 'নগদ (Nagad)' :
                    w.method === 'rocket' ? 'রকেট (Rocket)' : 'ব্যাংক ট্রান্সফার';
                  const badgeClass =
                    w.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    w.status === 'approved' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    w.status === 'rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                    'bg-amber-50 text-amber-800 border-amber-200';
                  const badgeLabel =
                    w.status === 'paid' ? 'পরিশোধিত' :
                    w.status === 'approved' ? 'অনুমোদিত' :
                    w.status === 'rejected' ? 'বাতিল ও রিফান্ড' : 'অপেক্ষমাণ';
                  const isFinal = w.status === 'paid' || w.status === 'rejected';
                  const remainingPts =
                    typeof w.userCurrentPoints === 'number'
                      ? w.userCurrentPoints
                      : users.find((u) => u.uid === w.uid)?.totalPoints ?? 0;
                  return (
                    <div key={w.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-slate-900">{w.userDisplayName}</span>
                            <span className="text-xs text-slate-500">({w.userEmail})</span>
                            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                              {badgeLabel}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm font-semibold text-blue-700">
                            {methodLabel} · <span className="font-mono">{w.accountNumber}</span>
                            {w.accountType ? ` (${w.accountType === 'personal' ? 'পার্সোনাল' : 'এজেন্ট'})` : ''}
                          </p>
                          {w.method === 'bank' && (
                            <p className="mt-1 text-xs text-slate-600">
                              ব্যাংক: {w.bankName} · নাম: {w.accountName}
                              {w.branchName ? ` · শাখা: ${w.branchName}` : ''}
                              {w.routingNumber ? ` · রাউটিং: ${w.routingNumber}` : ''}
                            </p>
                          )}
                          <p className="mt-1.5 text-xs text-slate-600">
                            {w.status === 'rejected'
                              ? `ফেরতকৃত পয়েন্ট: +${toBnNumber(w.pointsRequested)}`
                              : `ব্যালেন্স থেকে কাটা পয়েন্ট: -${toBnNumber(w.pointsRequested)}`}
                            {' · '}বর্তমান অবশিষ্ট ব্যালেন্স: <strong className="tabular-nums text-slate-900">{toBnNumber(remainingPts)} পয়েন্ট</strong>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">অনুরোধের সময়: {formatBnDateTime(w.createdAt)}</p>
                        </div>

                        <div className="text-left sm:text-right">
                          <p className="font-display tabular-nums text-2xl font-extrabold text-slate-900">৳{toBnNumber(w.amountBdt)}</p>
                          <p className="tabular-nums text-xs text-slate-500">{toBnNumber(w.pointsRequested)} পয়েন্ট</p>
                        </div>
                      </div>

                      {!isFinal ? (
                        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-12">
                          <input
                            type="text"
                            value={wdTxRefs[w.id] ?? w.transactionRef ?? ''}
                            onChange={(e) => setWdTxRefs((prev) => ({ ...prev, [w.id]: e.target.value }))}
                            placeholder="TrxID / রেফারেন্স (ঐচ্ছিক)"
                            className="h-10 rounded-xl border border-slate-200 px-3 text-xs sm:col-span-3"
                          />
                          <input
                            type="text"
                            value={wdNotes[w.id] ?? w.adminNote ?? ''}
                            onChange={(e) => setWdNotes((prev) => ({ ...prev, [w.id]: e.target.value }))}
                            placeholder="মন্তব্য / কারণ (ঐচ্ছিক)"
                            className="h-10 rounded-xl border border-slate-200 px-3 text-xs sm:col-span-3"
                          />
                          <div className="flex flex-wrap gap-2 sm:col-span-6 sm:justify-end">
                            {w.status === 'pending' && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleReviewWithdrawal(w.id, 'approved')}
                                className="min-h-[40px] rounded-xl bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                              >
                                অনুমোদন করুন
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleReviewWithdrawal(w.id, 'paid')}
                              className="min-h-[40px] rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              টাকা পরিশোধিত
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void handleReviewWithdrawal(w.id, 'rejected')}
                              className="min-h-[40px] rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              বাতিল ও পয়েন্ট ফেরত
                            </button>
                          </div>
                        </div>
                      ) : (
                        (w.transactionRef || w.adminNote) && (
                          <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                            {w.transactionRef ? <>TrxID: <span className="font-mono font-semibold text-emerald-700">{w.transactionRef}</span> · </> : null}
                            {w.adminNote ? <>নোট: {w.adminNote}</> : null}
                          </p>
                        )
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* QUESTIONS TAB */}
      {tab === 'questions' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveQuestion} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5 lg:self-start">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {editingQId ? 'প্রশ্ন সম্পাদনা করুন' : 'নতুন প্রশ্ন যোগ করুন'}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">ক্যাটাগরি</label>
                <select
                  value={qCat}
                  onChange={(e) => setQCat(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nameBn}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">লেভেল</label>
                  <input type="number" min={1} max={100} value={qLevel} onChange={(e) => setQLevel(Number(e.target.value))} className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">পয়েন্ট</label>
                  <input type="number" min={1} max={100} value={qPoints} onChange={(e) => setQPoints(Number(e.target.value))} className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">প্রশ্ন (বাংলায়)</label>
              <textarea
                rows={2}
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                placeholder="প্রশ্নটি লিখুন..."
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">৪টি অপশন ও সঠিক উত্তর নির্বাচন করুন</label>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={qCorrect === i}
                    onChange={() => setQCorrect(i)}
                    aria-label={`অপশন ${i + 1} সঠিক`}
                  />
                  <input
                    type="text"
                    value={qOpts[i]}
                    onChange={(e) => {
                      const next: [string, string, string, string] = [...qOpts] as [string, string, string, string];
                      next[i] = e.target.value;
                      setQOpts(next);
                    }}
                    placeholder={`অপশন ${i + 1}`}
                    required
                    className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">ব্যাখ্যা (ঐচ্ছিক)</label>
              <input
                type="text"
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="উত্তরের সংক্ষিপ্ত ব্যাখ্যা..."
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                <span>{editingQId ? 'আপডেট করুন' : 'প্রশ্ন যোগ করুন'}</span>
              </button>
              {editingQId && (
                <button type="button" onClick={resetQForm} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">
                  বাতিল
                </button>
              )}
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {questions.map((q) => (
              <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-blue-700">
                      {categories.find((c) => c.id === q.categoryId)?.nameBn || q.categoryId} · লেভেল {toBnNumber(q.level)} · {toBnNumber(q.points)} পয়েন্ট
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">{q.questionText}</p>
                    <p className="mt-1 text-xs text-emerald-700">সঠিক উত্তর: {q.options[q.correctIndex]}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQId(q.id);
                        setQCat(q.categoryId);
                        setQLevel(q.level);
                        setQText(q.questionText);
                        setQOpts([...q.options] as [string, string, string, string]);
                        setQCorrect(q.correctIndex);
                        setQExplanation(q.explanation || '');
                        setQPoints(q.points);
                      }}
                      className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                      aria-label="সম্পাদনা"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteQuestion(q.id)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      aria-label="মুছুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddCategory} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-4 lg:self-start">
            <h2 className="font-display text-xl font-bold text-slate-900">নতুন ক্যাটাগরি</h2>
            <input value={catId} onChange={(e) => setCatId(e.target.value)} placeholder="ইংরেজি আইডি (যেমন: literature)" required className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            <input value={catNameBn} onChange={(e) => setCatNameBn(e.target.value)} placeholder="বাংলা নাম (যেমন: বাংলা সাহিত্য)" required className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            <textarea rows={2} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="সংক্ষিপ্ত বিবরণ..." className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
            <button type="submit" disabled={saving} className="min-h-[42px] w-full rounded-xl bg-blue-600 text-sm font-semibold text-white">যোগ করুন</button>
          </form>
          <div className="space-y-2.5 lg:col-span-8">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4">
                <div>
                  <p className="font-bold text-slate-900">{c.nameBn} <span className="font-mono text-xs text-slate-400">({c.id})</span></p>
                  <p className="text-xs text-slate-500">{c.descriptionBn}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleCategory(c)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                >
                  {c.isActive ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXAMS TAB */}
      {tab === 'exams' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleAddExam} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 lg:col-span-5 lg:self-start">
            <h2 className="font-display text-xl font-bold text-slate-900">নতুন পরীক্ষা তৈরি করুন</h2>
            <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} placeholder="পরীক্ষার শিরোনাম" required className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            <textarea rows={2} value={examDesc} onChange={(e) => setExamDesc(e.target.value)} placeholder="বিবরণ" className="w-full rounded-xl border border-slate-200 p-3 text-sm" />
            <select value={examCat} onChange={(e) => setExamCat(e.target.value)} className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm">
              <option value="all">সকল বিষয়</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-slate-600">সময় (মিনিট)
                <input type="number" min={1} max={180} value={examDuration} onChange={(e) => setExamDuration(Number(e.target.value))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
              </label>
              <label className="text-xs text-slate-600">প্রশ্ন সংখ্যা
                <input type="number" min={1} max={100} value={examCount} onChange={(e) => setExamCount(Number(e.target.value))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
              </label>
              <label className="text-xs text-slate-600">পাস (%)
                <input type="number" min={10} max={100} value={examPass} onChange={(e) => setExamPass(Number(e.target.value))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
              </label>
              <label className="text-xs text-slate-600">পয়েন্ট/প্রশ্ন
                <input type="number" min={1} max={100} value={examPoints} onChange={(e) => setExamPoints(Number(e.target.value))} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
              </label>
            </div>
            <button type="submit" disabled={saving} className="min-h-[42px] w-full rounded-xl bg-blue-600 text-sm font-semibold text-white">পরীক্ষা সংরক্ষণ করুন</button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {exams.map((ex) => (
              <div key={ex.id} className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="font-bold text-slate-900">{ex.titleBn}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {toBnNumber(ex.durationMinutes)} মিনিট · {toBnNumber(ex.questionCount)} প্রশ্ন · পাস {toBnNumber(ex.passPercentage)}% · +{toBnNumber(ex.pointsPerCorrect)} পয়েন্ট
                  </p>
                </div>
                <button type="button" onClick={() => void handleDeleteExam(ex.id)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label="মুছুন">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === 'users' && (
        <div className="mt-6 space-y-6">
          <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3.5">নাম</th>
                  <th className="px-5 py-3.5">ইমেইল</th>
                  <th className="px-5 py-3.5">ভূমিকা</th>
                  <th className="px-5 py-3.5">কুইজ/পরীক্ষা</th>
                  <th className="px-5 py-3.5 text-right">পয়েন্ট</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{u.displayName}</td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5 text-slate-600">{u.role === 'admin' ? 'অ্যাডমিন' : 'ব্যবহারকারী'}</td>
                    <td className="tabular-nums px-5 py-3.5 text-slate-600">{toBnNumber(u.completedQuizzes)} / {toBnNumber(u.completedExams)}</td>
                    <td className="tabular-nums px-5 py-3.5 text-right font-bold text-blue-700">{toBnNumber(u.totalPoints)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAdjustPoints} className="grid grid-cols-1 gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-4">
            <select value={adjustUid} onChange={(e) => setAdjustUid(e.target.value)} required className="h-10 rounded-xl border border-slate-200 px-3 text-sm">
              <option value="">ব্যবহারকারী নির্বাচন করুন</option>
              {users.map((u) => <option key={u.uid} value={u.uid}>{u.displayName} ({u.totalPoints})</option>)}
            </select>
            <input type="number" value={adjustDelta} onChange={(e) => setAdjustDelta(Number(e.target.value))} placeholder="+/- পয়েন্ট" className="h-10 rounded-xl border border-slate-200 px-3 text-sm" />
            <input type="text" value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="কারণ লিখুন" className="h-10 rounded-xl border border-slate-200 px-3 text-sm" />
            <button type="submit" disabled={saving} className="h-10 rounded-xl bg-blue-600 text-sm font-semibold text-white">পয়েন্ট সমন্বয়</button>
          </form>
        </div>
      )}

      {/* RESULTS TAB */}
      {tab === 'results' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-bold text-slate-900">সাম্প্রতিক কুইজ ({toBnNumber(quizResults.length)})</h2>
            <div className="mt-3 divide-y divide-slate-100 text-sm">
              {quizResults.length === 0 ? <p className="py-4 text-slate-500">কোনো রেকর্ড নেই।</p> : quizResults.slice(0, 15).map((r) => (
                <div key={r.attemptId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{r.categoryNameBn} · লেভেল {toBnNumber(r.level || 1)}</p>
                    <p className="text-xs text-slate-500">{formatBnDateTime(r.submittedAt)}</p>
                  </div>
                  <span className="tabular-nums font-bold text-blue-700">{toBnNumber(r.percentage)}% (+{toBnNumber(r.pointsEarned)})</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-bold text-slate-900">সাম্প্রতিক পরীক্ষা ({toBnNumber(examResults.length)})</h2>
            <div className="mt-3 divide-y divide-slate-100 text-sm">
              {examResults.length === 0 ? <p className="py-4 text-slate-500">কোনো রেকর্ড নেই।</p> : examResults.slice(0, 15).map((r) => (
                <div key={r.attemptId} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-semibold text-slate-900">{r.examTitleBn}</p>
                    <p className="text-xs text-slate-500">{formatBnDateTime(r.submittedAt)}</p>
                  </div>
                  <span className="tabular-nums font-bold text-violet-700">{toBnNumber(r.percentage)}% (+{toBnNumber(r.pointsEarned)})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADS TAB */}
      {tab === 'ads' && settings && (
        <div className="mt-6 space-y-5 rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-slate-900">বিজ্ঞাপন ব্যবস্থাপনা (Advertica ও Start.io)</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Advertica রেসপন্সিভ ব্যানার</span>
              <input type="checkbox" checked={settings.ads.adverticaEnabled} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adverticaEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50/40 p-4 text-sm font-medium">
              <span>Advertica Redirect Ad</span>
              <input type="checkbox" checked={Boolean(settings.ads.adverticaRedirectEnabled)} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adverticaRedirectEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Advertica Direct Link</span>
              <input type="checkbox" checked={settings.ads.adverticaDirectLinkEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adverticaDirectLinkEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Adsterra ৭২৮×৯০ ব্যানার</span>
              <input type="checkbox" checked={settings.ads.adsterraBannerEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adsterraBannerEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Adsterra ৩০০×২৫০ ব্যানার</span>
              <input type="checkbox" checked={settings.ads.adsterraRectEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adsterraRectEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Adsterra নেটিভ ব্যানার</span>
              <input type="checkbox" checked={settings.ads.adsterraNativeEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adsterraNativeEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Adsterra Popunder</span>
              <input type="checkbox" checked={settings.ads.adsterraPopunderEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, adsterraPopunderEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>কুইজের আগে ও পরে বিজ্ঞাপন বিরতি</span>
              <input type="checkbox" checked={settings.ads.quizInterstitialEnabled ?? true} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, quizInterstitialEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>Start.io মডিউল</span>
              <input type="checkbox" checked={settings.ads.startioEnabled} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, startioEnabled: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>হোম পেজে দেখান</span>
              <input type="checkbox" checked={settings.ads.showOnHome} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, showOnHome: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>ড্যাশবোর্ডে দেখান</span>
              <input type="checkbox" checked={settings.ads.showOnDashboard} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, showOnDashboard: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>ক্যাটাগরি পেজে দেখান</span>
              <input type="checkbox" checked={settings.ads.showOnCategories} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, showOnCategories: e.target.checked } })} />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-medium">
              <span>ফলাফল ও লিডারবোর্ডে দেখান</span>
              <input type="checkbox" checked={settings.ads.showOnResult} onChange={(e) => setSettings({ ...settings, ads: { ...settings.ads, showOnResult: e.target.checked, showOnLeaderboard: e.target.checked } })} />
            </label>
          </div>
          <StartIoAdSlot enabled={settings.ads.startioEnabled} appId={settings.ads.startioAppId} showNoticeToAdmin />
          <button type="button" disabled={saving} onClick={() => void handleSaveSettings(settings)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white">
            <Save className="h-4 w-4" />
            <span>বিজ্ঞাপন সেটিংস সংরক্ষণ করুন</span>
          </button>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && settings && (
        <div className="mt-6 space-y-5 rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-xl font-bold text-slate-900">ওয়েবসাইট ও পয়েন্ট সেটিংস</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">ওয়েবসাইটের নাম
              <input value={settings.siteName} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700">সাপোর্ট ইমেইল
              <input value={settings.supportEmail} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700">কুইজ সঠিক উত্তর পয়েন্ট
              <input type="number" min={1} max={100} value={settings.points.pointsPerCorrectQuiz} onChange={(e) => setSettings({ ...settings, points: { ...settings.points, pointsPerCorrectQuiz: Number(e.target.value) } })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700">কুইজ পাস শতাংশ (%)
              <input type="number" min={10} max={100} value={settings.points.passPercentageQuiz} onChange={(e) => setSettings({ ...settings, points: { ...settings.points, passPercentageQuiz: Number(e.target.value) } })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700">প্রতি লেভেলে প্রশ্ন সংখ্যা
              <input type="number" min={3} max={25} value={settings.points.questionsPerLevel} onChange={(e) => setSettings({ ...settings, points: { ...settings.points, questionsPerLevel: Number(e.target.value) } })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
            <label className="text-xs font-semibold text-slate-700">সর্বোচ্চ লেভেল সংখ্যা
              <input type="number" min={10} max={100} value={settings.points.maxLevels} onChange={(e) => setSettings({ ...settings, points: { ...settings.points, maxLevels: Number(e.target.value) } })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
            </label>
          </div>
          <label className="block text-xs font-semibold text-slate-700">ঘোষণা বার্তা
            <input value={settings.announcementBn} onChange={(e) => setSettings({ ...settings, announcementBn: e.target.value })} className="mt-1 h-10 w-full rounded-xl border border-slate-200 px-3 text-sm" />
          </label>
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">পেমেন্ট ও উত্তোলন সেটিংস</h3>
                <p className="text-xs text-slate-600">বিকাশ, নগদ, রকেট ও ব্যাংক উত্তোলনের নিয়মাবলি নিয়ন্ত্রণ করুন।</p>
              </div>
              <label className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800">
                <span>উত্তোলন ব্যবস্থা চালু</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.points.paymentFeaturesEnabled)}
                  onChange={(e) => setSettings({ ...settings, points: { ...settings.points, paymentFeaturesEnabled: e.target.checked } })}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="text-xs font-semibold text-slate-700">কত পয়েন্ট = ৳১ টাকা
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={settings.points.pointsPerTaka ?? 10}
                  onChange={(e) => setSettings({ ...settings, points: { ...settings.points, pointsPerTaka: Number(e.target.value) } })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">সর্বনিম্ন উত্তোলন (পয়েন্ট)
                <input
                  type="number"
                  min={10}
                  max={100000}
                  value={settings.points.minWithdrawPoints ?? 500}
                  onChange={(e) => setSettings({ ...settings, points: { ...settings.points, minWithdrawPoints: Number(e.target.value) } })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                />
              </label>
              <label className="text-xs font-semibold text-slate-700">সর্বোচ্চ উত্তোলন (পয়েন্ট)
                <input
                  type="number"
                  min={100}
                  max={1000000}
                  value={settings.points.maxWithdrawPoints ?? 50000}
                  onChange={(e) => setSettings({ ...settings, points: { ...settings.points, maxWithdrawPoints: Number(e.target.value) } })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                />
              </label>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">চালু পেমেন্ট মাধ্যমসমূহ</p>
              <div className="flex flex-wrap gap-2.5">
                {([
                  { id: 'bkash', label: 'বিকাশ (bKash)' },
                  { id: 'nagad', label: 'নগদ (Nagad)' },
                  { id: 'rocket', label: 'রকেট (Rocket)' },
                  { id: 'bank', label: 'ব্যাংক ট্রান্সফার' },
                ] as Array<{ id: PaymentMethod; label: string }>).map((m) => {
                  const list = settings.points.enabledPaymentMethods?.length
                    ? settings.points.enabledPaymentMethods
                    : (['bkash', 'nagad', 'rocket', 'bank'] as PaymentMethod[]);
                  const checked = list.includes(m.id);
                  return (
                    <label key={m.id} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const nextList = e.target.checked
                            ? Array.from(new Set([...list, m.id]))
                            : list.filter((x) => x !== m.id);
                          setSettings({
                            ...settings,
                            points: { ...settings.points, enabledPaymentMethods: nextList.length ? nextList : [m.id] },
                          });
                        }}
                      />
                      <span>{m.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="block text-xs font-semibold text-slate-700">উত্তোলন নির্দেশনা বার্তা
              <input
                value={settings.points.withdrawNoticeBn || ''}
                onChange={(e) => setSettings({ ...settings, points: { ...settings.points, withdrawNoticeBn: e.target.value } })}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              />
            </label>
          </div>
          <button type="button" disabled={saving} onClick={() => void handleSaveSettings(settings)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white">
            <Save className="h-4 w-4" />
            <span>সেটিংস সংরক্ষণ করুন</span>
          </button>
        </div>
      )}

      {/* MESSAGES TAB */}
      {tab === 'messages' && (
        <div className="mt-6 space-y-3">
          {messages.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              এখনো কোনো যোগাযোগ বার্তা আসেনি।
            </div>
          ) : messages.map((m) => (
            <div key={m.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-slate-900">{m.subject}</p>
                <span className="text-xs text-slate-500">{formatBnDateTime(m.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs font-medium text-blue-700">{m.name} · {m.email}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
