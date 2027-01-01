import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { AdsterraPopunder, AdverticaRedirectAd } from './components/AdsModule';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { LevelsPage } from './pages/LevelsPage';
import { QuizPlayPage } from './pages/QuizPlayPage';
import { ExamsPage } from './pages/ExamsPage';
import { ExamPlayPage } from './pages/ExamPlayPage';
import { ResultPage } from './pages/ResultPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { PointsHistoryPage } from './pages/PointsHistoryPage';
import { WithdrawPage } from './pages/WithdrawPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';
import type { PageRoute } from './types/quiz';

const PROTECTED_ROUTES: PageRoute[] = [
  'dashboard',
  'categories',
  'levels',
  'quiz',
  'exams',
  'exam-play',
  'result',
  'profile',
  'points-history',
  'withdraw',
  'admin',
];

const GATE_COPY: Partial<Record<PageRoute, { title: string; description: string }>> = {
  categories: {
    title: 'কুইজ দেখতে Google দিয়ে লগইন করুন',
    description: '১১টি বিষয়ের বাংলা কুইজ খেলতে ও আপনার অগ্রগতি সংরক্ষণ করতে Gmail / Google অ্যাকাউন্টে প্রবেশ করুন।',
  },
  levels: {
    title: 'লেভেল খুলতে Google দিয়ে লগইন করুন',
    description: 'আপনার ১–১০০ লেভেলের অগ্রগতি ও সেরা স্কোর Firestore-এ নিরাপদে সংরক্ষিত থাকে।',
  },
  quiz: {
    title: 'কুইজ খেলতে Google দিয়ে লগইন করুন',
    description: 'সঠিক উত্তরে পয়েন্ট অর্জন ও পরবর্তী লেভেল আনলক করতে Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।',
  },
  exams: {
    title: 'অনলাইন পরীক্ষায় অংশ নিতে লগইন করুন',
    description: 'সময়ভিত্তিক পরীক্ষা দিতে এবং আপনার পরীক্ষার ফলাফল সংরক্ষণ করতে Continue with Google বাটনে ক্লিক করুন।',
  },
  'exam-play': {
    title: 'পরীক্ষা শুরু করতে লগইন করুন',
    description: 'নিরাপদ সার্ভার-যাচাইকৃত পরীক্ষার জন্য Google অ্যাকাউন্ট দিয়ে সাইন-ইন বাধ্যতামূলক।',
  },
  dashboard: {
    title: 'ব্যক্তিগত ড্যাশবোর্ডে প্রবেশ করুন',
    description: 'আপনার মোট পয়েন্ট, সম্পন্ন কুইজ, পরীক্ষার ইতিহাস ও লেভেল অগ্রগতি দেখতে Google দিয়ে লগইন করুন।',
  },
  withdraw: {
    title: 'টাকা উত্তোলন করতে Google দিয়ে লগইন করুন',
    description: 'বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্টে নিরাপদে উত্তোলনের অনুরোধ পাঠাতে প্রথমে লগইন করুন।',
  },
  admin: {
    title: 'অ্যাডমিন যাচাইকরণ প্রয়োজন',
    description: 'প্রথমে আপনার অনুমোদিত অ্যাডমিন Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।',
  },
};

const ToastBanner: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;
  const styles =
    toast.type === 'success'
      ? 'border-emerald-200 bg-emerald-600 text-white'
      : toast.type === 'error'
        ? 'border-rose-200 bg-rose-600 text-white'
        : 'border-slate-700 bg-slate-900 text-white';
  return (
    <div
      role="status"
      className={`fixed bottom-20 left-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 rounded-2xl border px-4 py-3 text-center text-sm font-medium shadow-lg md:bottom-6 ${styles}`}
    >
      {toast.text}
    </div>
  );
};

const MainRouter: React.FC = () => {
  const { route, firebaseUser, authReady, settings, setRedirectAfterAuth } = useApp();

  const isProtected = PROTECTED_ROUTES.includes(route);
  const popunderAllowed =
    Boolean(settings.ads.adsterraPopunderEnabled ?? true) &&
    route !== 'quiz' &&
    route !== 'exam-play' &&
    route !== 'withdraw' &&
    route !== 'admin';
  const redirectAdAllowed =
    Boolean(settings.ads.adverticaRedirectEnabled) &&
    route !== 'auth' &&
    route !== 'quiz' &&
    route !== 'exam-play' &&
    route !== 'withdraw' &&
    route !== 'admin';

  useEffect(() => {
    if (authReady && isProtected && !firebaseUser) {
      setRedirectAfterAuth(route);
    }
  }, [authReady, firebaseUser, isProtected, route, setRedirectAfterAuth]);

  const renderPage = () => {
    if (isProtected) {
      if (!authReady) {
        return (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4">
            <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-slate-600">অ্যাকাউন্ট যাচাই করা হচ্ছে...</p>
          </div>
        );
      }
      if (!firebaseUser) {
        const copy = GATE_COPY[route];
        return <AuthPage gateTitle={copy?.title} gateDescription={copy?.description} />;
      }
    }

    switch (route) {
      case 'home':
        return <HomePage />;
      case 'auth':
        return <AuthPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'levels':
        return <LevelsPage />;
      case 'quiz':
        return <QuizPlayPage />;
      case 'exams':
        return <ExamsPage />;
      case 'exam-play':
        return <ExamPlayPage />;
      case 'result':
        return <ResultPage />;
      case 'leaderboard':
        return <LeaderboardPage />;
      case 'profile':
        return <ProfilePage />;
      case 'points-history':
        return <PointsHistoryPage />;
      case 'withdraw':
        return <WithdrawPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsPage />;
      case 'admin':
        return <AdminPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-slate-900">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      <Footer />
      <MobileBottomNav />
      <ToastBanner />
      <AdsterraPopunder enabled={popunderAllowed} />
      <AdverticaRedirectAd enabled={redirectAdAllowed} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
