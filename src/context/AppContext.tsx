import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../config/firebaseConfig';
import { apiRequest } from '../services/apiClient';
import { DEFAULT_CATEGORIES } from '../data/categories';
import { DEFAULT_EXAMS, DEFAULT_SITE_SETTINGS } from '../data/defaultExams';
import type {
  PageRoute,
  QuizCategory,
  ExamConfig,
  SiteSettings,
  UserStats,
  QuizSubmissionResult,
  PointsHistoryEntry,
} from '../types/quiz';

interface BootstrapStats {
  totalCategories: number;
  totalQuestions: number;
  totalLevels: number;
  totalUsers: number;
  totalExams: number;
}

interface AppContextValue {
  route: PageRoute;
  navigate: (nextRoute: PageRoute) => void;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  userStats: UserStats | null;
  quizHistory: QuizSubmissionResult[];
  examHistory: QuizSubmissionResult[];
  pointsHistory: PointsHistoryEntry[];
  categories: QuizCategory[];
  exams: ExamConfig[];
  settings: SiteSettings;
  platformStats: BootstrapStats;
  selectedCategoryId: string;
  setSelectedCategoryId: (id: string) => void;
  selectedLevel: number;
  setSelectedLevel: (lvl: number) => void;
  selectedExamId: string | null;
  setSelectedExamId: (id: string | null) => void;
  latestResult: QuizSubmissionResult | null;
  setLatestResult: (result: QuizSubmissionResult | null) => void;
  redirectAfterAuth: PageRoute | null;
  setRedirectAfterAuth: (route: PageRoute | null) => void;
  toast: { type: 'success' | 'error' | 'info'; text: string } | null;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  refreshBootstrap: () => Promise<void>;
  refreshMe: () => Promise<void>;
  signInGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const VALID_ROUTES: PageRoute[] = [
  'home',
  'auth',
  'dashboard',
  'categories',
  'levels',
  'quiz',
  'exams',
  'exam-play',
  'result',
  'leaderboard',
  'profile',
  'points-history',
  'withdraw',
  'contact',
  'privacy',
  'terms',
  'admin',
];

function getInitialRoute(): PageRoute {
  const hash = window.location.hash.replace(/^#\/?/, '').trim() as PageRoute;
  if (VALID_ROUTES.includes(hash)) return hash;
  return 'home';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>(getInitialRoute);
  const [redirectAfterAuth, setRedirectAfterAuth] = useState<PageRoute | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [quizHistory, setQuizHistory] = useState<QuizSubmissionResult[]>([]);
  const [examHistory, setExamHistory] = useState<QuizSubmissionResult[]>([]);
  const [pointsHistory, setPointsHistory] = useState<PointsHistoryEntry[]>([]);
  const [categories, setCategories] = useState<QuizCategory[]>(DEFAULT_CATEGORIES);
  const [exams, setExams] = useState<ExamConfig[]>(DEFAULT_EXAMS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [platformStats, setPlatformStats] = useState<BootstrapStats>({
    totalCategories: DEFAULT_CATEGORIES.length,
    totalQuestions: 58,
    totalLevels: 100,
    totalUsers: 0,
    totalExams: DEFAULT_EXAMS.length,
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('general-knowledge');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<QuizSubmissionResult | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.text === text ? null : prev));
    }, 3600);
  }, []);

  const navigate = useCallback((nextRoute: PageRoute) => {
    setRoute(nextRoute);
    if (window.location.hash !== `#/${nextRoute}`) {
      window.location.hash = `/${nextRoute}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(getInitialRoute());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<{
        categories: QuizCategory[];
        exams: ExamConfig[];
        settings: SiteSettings;
        stats: BootstrapStats;
      }>('/api/bootstrap');
      if (data.categories?.length) setCategories(data.categories);
      if (data.exams) setExams(data.exams);
      if (data.settings) setSettings(data.settings);
      if (data.stats) setPlatformStats(data.stats);
    } catch {
      // Keep default bundled Bengali categories/settings if unreachable
    }
  }, []);

  /**
   * Ensure exactly one Firestore user profile exists per Google UID.
   * Never creates duplicate accounts and never overwrites existing points/progress.
   */
  const ensureFirestoreUserProfile = useCallback(async (user: FirebaseUser): Promise<{
    profile: Partial<UserStats> | null;
    unlockedLevels: Record<string, number>;
    bestScores: Record<string, Record<string, number>>;
    fsQuizHistory: QuizSubmissionResult[];
    fsExamHistory: QuizSubmissionResult[];
  }> => {
    const empty = {
      profile: null,
      unlockedLevels: {} as Record<string, number>,
      bestScores: {} as Record<string, Record<string, number>>,
      fsQuizHistory: [] as QuizSubmissionResult[],
      fsExamHistory: [] as QuizSubmissionResult[],
    };
    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        // First-time Google sign-in: create immutable-role initial profile document keyed by UID
        const initialName = (user.displayName || user.email?.split('@')[0] || 'শিক্ষার্থী').slice(0, 100);
        const initialPhoto = (user.photoURL || '').slice(0, 500);
        await setDoc(userRef, {
          uid: user.uid,
          displayName: initialName,
          email: (user.email || '').slice(0, 200),
          photoURL: initialPhoto,
          totalPoints: 0,
          completedQuizzes: 0,
          completedExams: 0,
          role: 'user',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        // Returning user: refresh only safe display fields if changed, never overwrite points/role/progress
        const data = userSnap.data();
        const nextName = (user.displayName || data.displayName || 'শিক্ষার্থী').slice(0, 100);
        const nextPhoto = (user.photoURL || data.photoURL || '').slice(0, 500);
        if (nextName !== data.displayName || nextPhoto !== (data.photoURL || '')) {
          await updateDoc(userRef, {
            displayName: nextName,
            photoURL: nextPhoto,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const freshSnap = await getDoc(userRef);
      const freshData = freshSnap.exists() ? freshSnap.data() : null;

      // Load saved level progress from Firestore subcollection
      const unlockedLevels: Record<string, number> = {};
      const bestScores: Record<string, Record<string, number>> = {};
      const progressSnap = await getDocs(query(collection(db, 'users', user.uid, 'progress'), limit(50)));
      progressSnap.forEach((docSnap) => {
        const pd = docSnap.data();
        if (typeof pd.unlockedLevel === 'number') {
          unlockedLevels[docSnap.id] = pd.unlockedLevel;
        }
        if (pd.bestScores && typeof pd.bestScores === 'object') {
          bestScores[docSnap.id] = pd.bestScores as Record<string, number>;
        }
      });

      // Load saved quiz & exam history from Firestore (bounded queries)
      const fsQuizHistory: QuizSubmissionResult[] = [];
      const qrSnap = await getDocs(
        query(collection(db, 'quiz_results'), where('uid', '==', user.uid), limit(30))
      );
      qrSnap.forEach((d) => {
        fsQuizHistory.push(d.data() as QuizSubmissionResult);
      });

      const fsExamHistory: QuizSubmissionResult[] = [];
      const erSnap = await getDocs(
        query(collection(db, 'exam_results'), where('uid', '==', user.uid), limit(30))
      );
      erSnap.forEach((d) => {
        fsExamHistory.push(d.data() as QuizSubmissionResult);
      });

      return {
        profile: freshData
          ? {
              totalPoints: typeof freshData.totalPoints === 'number' ? freshData.totalPoints : 0,
              completedQuizzes: typeof freshData.completedQuizzes === 'number' ? freshData.completedQuizzes : 0,
              completedExams: typeof freshData.completedExams === 'number' ? freshData.completedExams : 0,
              displayName: typeof freshData.displayName === 'string' ? freshData.displayName : undefined,
              photoURL: typeof freshData.photoURL === 'string' ? freshData.photoURL : undefined,
            }
          : null,
        unlockedLevels,
        bestScores,
        fsQuizHistory,
        fsExamHistory,
      };
    } catch {
      // Non-blocking fallback when sr-earn-pro Firestore rules are still being configured
      return empty;
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      setUserStats(null);
      setQuizHistory([]);
      setExamHistory([]);
      setPointsHistory([]);
      return;
    }
    try {
      const [apiData, fsData] = await Promise.all([
        apiRequest<{
          user: UserStats;
          quizHistory: QuizSubmissionResult[];
          examHistory: QuizSubmissionResult[];
          pointsHistory: PointsHistoryEntry[];
        }>('/api/me', {}, true),
        ensureFirestoreUserProfile(current),
      ]);

      // Merge Firestore saved progress with authoritative server API response (pick higher verified value)
      const mergedUnlocked: Record<string, number> = { ...(apiData.user.unlockedLevels || {}) };
      for (const [catId, lvl] of Object.entries(fsData.unlockedLevels)) {
        mergedUnlocked[catId] = Math.max(mergedUnlocked[catId] || 1, lvl);
      }

      const mergedBestScores: Record<string, Record<string, number>> = { ...(apiData.user.bestScores || {}) };
      for (const [catId, levelsObj] of Object.entries(fsData.bestScores)) {
        mergedBestScores[catId] = { ...(mergedBestScores[catId] || {}) };
        for (const [lvlKey, pct] of Object.entries(levelsObj)) {
          mergedBestScores[catId][lvlKey] = Math.max(mergedBestScores[catId][lvlKey] || 0, Number(pct) || 0);
        }
      }

      setUserStats({
        ...apiData.user,
        totalPoints: apiData.user.totalPoints ?? 0,
        completedQuizzes: Math.max(apiData.user.completedQuizzes || 0, fsData.profile?.completedQuizzes || 0),
        completedExams: Math.max(apiData.user.completedExams || 0, fsData.profile?.completedExams || 0),
        unlockedLevels: mergedUnlocked,
        bestScores: mergedBestScores,
      });

      // Deduplicate quiz & exam histories by attemptId
      const quizMap = new Map<string, QuizSubmissionResult>();
      for (const item of [...(apiData.quizHistory || []), ...fsData.fsQuizHistory]) {
        if (item?.attemptId && !quizMap.has(item.attemptId)) {
          quizMap.set(item.attemptId, item);
        }
      }
      setQuizHistory(Array.from(quizMap.values()));

      const examMap = new Map<string, QuizSubmissionResult>();
      for (const item of [...(apiData.examHistory || []), ...fsData.fsExamHistory]) {
        if (item?.attemptId && !examMap.has(item.attemptId)) {
          examMap.set(item.attemptId, item);
        }
      }
      setExamHistory(Array.from(examMap.values()));

      setPointsHistory(apiData.pointsHistory || []);
    } catch (err) {
      console.error('Failed to load profile:', err instanceof Error ? err.message : String(err));
    }
  }, [ensureFirestoreUserProfile]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      // Enforce Google Sign-In only: sign out any non-Google sessions if present
      if (user) {
        const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
        if (!isGoogle) {
          await signOut(auth);
          setFirebaseUser(null);
          setUserStats(null);
          setQuizHistory([]);
          setExamHistory([]);
          setPointsHistory([]);
          setAuthReady(true);
          return;
        }
      }
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        await refreshMe();
      } else {
        setUserStats(null);
        setQuizHistory([]);
        setExamHistory([]);
        setPointsHistory([]);
      }
    });
    return unsub;
  }, [refreshMe]);

  const signInGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const isGoogle = cred.user.providerData.some((p) => p.providerId === 'google.com');
    if (!isGoogle) {
      await signOut(auth);
      throw new Error('শুধুমাত্র Google / Gmail অ্যাকাউন্ট দিয়ে সাইন-ইন অনুমোদিত।');
    }
    await ensureFirestoreUserProfile(cred.user);
    await refreshMe();
    showToast('সফলভাবে Google অ্যাকাউন্ট দিয়ে লগইন হয়েছে।', 'success');
  }, [ensureFirestoreUserProfile, refreshMe, showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserStats(null);
    setQuizHistory([]);
    setExamHistory([]);
    setPointsHistory([]);
    setLatestResult(null);
    setRedirectAfterAuth(null);
    navigate('home');
    showToast('আপনি সফলভাবে লগআউট করেছেন।', 'info');
  }, [navigate, showToast]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        firebaseUser,
        authReady,
        userStats,
        quizHistory,
        examHistory,
        pointsHistory,
        categories,
        exams,
        settings,
        platformStats,
        selectedCategoryId,
        setSelectedCategoryId,
        selectedLevel,
        setSelectedLevel,
        selectedExamId,
        setSelectedExamId,
        latestResult,
        setLatestResult,
        redirectAfterAuth,
        setRedirectAfterAuth,
        toast,
        showToast,
        refreshBootstrap,
        refreshMe,
        signInGoogle,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
