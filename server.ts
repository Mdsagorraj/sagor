import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_CATEGORIES } from './src/data/categories';
import { SAMPLE_QUESTIONS } from './src/data/sampleQuestions';
import { DEFAULT_EXAMS, DEFAULT_SITE_SETTINGS } from './src/data/defaultExams';
import type {
  QuizCategory,
  QuizQuestionAdmin,
  QuizQuestionPublic,
  ExamConfig,
  SiteSettings,
  UserStats,
  QuizSubmissionResult,
  PointsHistoryEntry,
  ContactMessage,
  AnswerReviewItem,
  PaymentMethod,
  WithdrawalRequest,
  WithdrawalStatus,
} from './src/types/quiz';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FIREBASE_PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || 'sr-earn-pro';
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'mdsagorraj2002@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Initialize Firebase Admin solely for IAM-free ID token verification
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const adminAuth = getAuth(adminApp);

// Safe local store path (authoritative server-side persistence in preview/Node server)
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'quiz-earn-store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

interface ActiveExamSession {
  sessionId: string;
  uid: string;
  examId: string;
  questionIds: string[];
  startedAtMs: number;
  expiresAtMs: number;
  submitted: boolean;
}

interface StoreState {
  categories: QuizCategory[];
  questions: QuizQuestionAdmin[];
  exams: ExamConfig[];
  settings: SiteSettings;
  users: Record<string, UserStats>;
  quizResults: QuizSubmissionResult[];
  examResults: QuizSubmissionResult[];
  pointsHistory: PointsHistoryEntry[];
  withdrawals: WithdrawalRequest[];
  contactMessages: ContactMessage[];
  submittedAttempts: Record<string, { uid: string; mode: string; submittedAt: string }>;
  examSessions: Record<string, ActiveExamSession>;
}

function createInitialStore(): StoreState {
  return {
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    questions: SAMPLE_QUESTIONS.map((q) => ({ ...q, createdAt: new Date().toISOString() })),
    exams: DEFAULT_EXAMS.map((e) => ({ ...e, createdAt: new Date().toISOString() })),
    settings: JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)),
    users: {},
    quizResults: [],
    examResults: [],
    pointsHistory: [],
    withdrawals: [],
    contactMessages: [],
    submittedAttempts: {},
    examSessions: {},
  };
}

function loadStore(): StoreState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = createInitialStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreState>;
    const initial = createInitialStore();
    const parsedPoints = parsed.settings?.points;
    const isPrePaymentUpgrade = !parsedPoints || typeof parsedPoints.pointsPerTaka !== 'number';
    const mergedPoints = {
      ...initial.settings.points,
      ...(parsedPoints || {}),
      ...(isPrePaymentUpgrade ? { paymentFeaturesEnabled: true } : {}),
    };
    if (!Array.isArray(mergedPoints.enabledPaymentMethods) || mergedPoints.enabledPaymentMethods.length === 0) {
      mergedPoints.enabledPaymentMethods = ['bkash', 'nagad', 'rocket', 'bank'];
    }
    return {
      categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : initial.categories,
      questions: Array.isArray(parsed.questions) && parsed.questions.length ? parsed.questions : initial.questions,
      exams: Array.isArray(parsed.exams) && parsed.exams.length ? parsed.exams : initial.exams,
      settings: parsed.settings ? { ...initial.settings, ...parsed.settings, points: mergedPoints, ads: { ...initial.settings.ads, ...(parsed.settings.ads || {}) } } : initial.settings,
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      quizResults: Array.isArray(parsed.quizResults) ? parsed.quizResults : [],
      examResults: Array.isArray(parsed.examResults) ? parsed.examResults : [],
      pointsHistory: Array.isArray(parsed.pointsHistory) ? parsed.pointsHistory : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
      contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
      submittedAttempts: parsed.submittedAttempts && typeof parsed.submittedAttempts === 'object' ? parsed.submittedAttempts : {},
      examSessions: parsed.examSessions && typeof parsed.examSessions === 'object' ? parsed.examSessions : {},
    };
  } catch {
    return createInitialStore();
  }
}

let store: StoreState = loadStore();

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = path.resolve(DATA_DIR, `store.${crypto.randomBytes(6).toString('hex')}.tmp`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) return;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.error('Failed to persist store:', err instanceof Error ? err.message : String(err));
  }
}

interface AuthedRequest extends Request {
  user?: DecodedIdToken;
}

function isAdminToken(decoded: DecodedIdToken): boolean {
  if (decoded.admin === true) return true;
  if (decoded.email && decoded.email_verified === true && ADMIN_EMAILS.includes(decoded.email.toLowerCase())) {
    return true;
  }
  const existingUser = store.users[decoded.uid];
  if (existingUser && existingUser.role === 'admin') {
    return true;
  }
  return false;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন।' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'লগইন টোকেন পাওয়া যায়নি।' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded.firebase?.sign_in_provider !== 'google.com') {
      res.status(403).json({ error: 'শুধুমাত্র Google / Gmail অ্যাকাউন্ট দিয়ে সাইন-ইন অনুমোদিত।' });
      return;
    }
    req.user = decoded;
    ensureUserRecord(decoded);
    next();
  } catch {
    res.status(401).json({ error: 'আপনার সেশনের মেয়াদ শেষ হয়েছে বা টোকেনটি সঠিক নয়। পুনরায় লগইন করুন।' });
  }
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  await requireAuth(req, res, () => {
    if (!req.user || !isAdminToken(req.user)) {
      res.status(403).json({ error: 'এই অংশে প্রবেশের জন্য অ্যাডমিন অনুমতি প্রয়োজন।' });
      return;
    }
    next();
  });
}

function ensureUserRecord(decoded: DecodedIdToken): UserStats {
  const uid = decoded.uid;
  const email = (decoded.email || '').trim().toLowerCase();
  const isBootstrapAdmin = Boolean(decoded.email_verified && email && ADMIN_EMAILS.includes(email));
  const now = new Date().toISOString();

  if (!store.users[uid]) {
    store.users[uid] = {
      uid,
      displayName: (decoded.name || email.split('@')[0] || 'শিক্ষার্থী').slice(0, 100),
      email,
      photoURL: typeof decoded.picture === 'string' ? decoded.picture.slice(0, 500) : '',
      role: isBootstrapAdmin || decoded.admin === true ? 'admin' : 'user',
      totalPoints: 0,
      completedQuizzes: 0,
      completedExams: 0,
      unlockedLevels: {},
      bestScores: {},
      createdAt: now,
      updatedAt: now,
    };
    saveStore();
  } else {
    let changed = false;
    if (isBootstrapAdmin && store.users[uid].role !== 'admin') {
      store.users[uid].role = 'admin';
      changed = true;
    }
    if (decoded.picture && !store.users[uid].photoURL) {
      store.users[uid].photoURL = String(decoded.picture).slice(0, 500);
      changed = true;
    }
    if (changed) saveStore();
  }

  return store.users[uid];
}

function sanitizeId(input: unknown, maxLen = 64): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  if (!/^[a-zA-Z0-9_\-]+$/.test(trimmed)) return null;
  return trimmed;
}

function sanitizeText(input: unknown, minLen: number, maxLen: number): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (trimmed.length < minLen || trimmed.length > maxLen) return null;
  return trimmed;
}

function toPublicQuestion(q: QuizQuestionAdmin): QuizQuestionPublic {
  return {
    id: q.id,
    categoryId: q.categoryId,
    level: q.level,
    questionText: q.questionText,
    options: q.options,
    points: q.points,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickQuestionsForLevel(categoryId: string, level: number, count: number): QuizQuestionAdmin[] {
  const exact = store.questions.filter((q) => q.categoryId === categoryId && q.level === level);
  if (exact.length >= count) {
    return shuffleArray(exact).slice(0, count);
  }
  const sameCategory = store.questions.filter((q) => q.categoryId === categoryId && q.level !== level);
  const combined = [...exact, ...shuffleArray(sameCategory)];
  if (combined.length >= count) {
    return combined.slice(0, count);
  }
  // Fill remaining slots from other categories so every level 1–100 is playable
  const others = shuffleArray(store.questions.filter((q) => q.categoryId !== categoryId));
  return [...combined, ...others].slice(0, Math.min(count, store.questions.length));
}

function highestLevelFor(user: UserStats): number {
  const vals = Object.values(user.unlockedLevels || {});
  if (vals.length === 0) return 1;
  return Math.max(1, ...vals);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---- Public API Routes ----

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', projectId: FIREBASE_PROJECT_ID });
});

app.get('/api/bootstrap', (_req, res) => {
  const categories = store.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      ...c,
      questionCount: store.questions.filter((q) => q.categoryId === c.id).length,
    }));

  const exams = store.exams.filter((e) => e.isActive);
  const totalQuestions = store.questions.length;

  res.json({
    categories,
    exams,
    settings: store.settings,
    stats: {
      totalCategories: categories.length,
      totalQuestions,
      totalLevels: store.settings.points.maxLevels,
      totalUsers: Object.keys(store.users).length,
      totalExams: exams.length,
    },
  });
});

app.get('/api/leaderboard', (_req, res) => {
  const entries = Object.values(store.users)
    .map((u) => ({
      uid: u.uid,
      displayName: u.displayName,
      photoURL: u.photoURL || '',
      totalPoints: u.totalPoints,
      completedQuizzes: u.completedQuizzes,
      completedExams: u.completedExams,
      highestLevel: highestLevelFor(u),
      updatedAt: u.updatedAt,
    }))
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return b.completedQuizzes - a.completedQuizzes;
    })
    .slice(0, 50);

  res.json({ entries });
});

app.post('/api/contact', (req, res) => {
  const name = sanitizeText(req.body?.name, 2, 100);
  const email = sanitizeText(req.body?.email, 5, 200);
  const subject = sanitizeText(req.body?.subject, 2, 150);
  const message = sanitizeText(req.body?.message, 10, 2000);

  if (!name || !email || !subject || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'অনুগ্রহ করে সকল তথ্য সঠিকভাবে পূরণ করুন (বার্তা কমপক্ষে ১০ অক্ষরের)।' });
    return;
  }

  const entry: ContactMessage = {
    id: `msg_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    name,
    email,
    subject,
    message,
    createdAt: new Date().toISOString(),
  };

  store.contactMessages.unshift(entry);
  if (store.contactMessages.length > 500) {
    store.contactMessages = store.contactMessages.slice(0, 500);
  }
  saveStore();

  res.status(201).json({ success: true, message: 'আপনার বার্তা সফলভাবে পাঠানো হয়েছে। আমরা শীঘ্রই যোগাযোগ করব।' });
});

// ---- Authenticated User Routes ----

app.get('/api/me', requireAuth, (req: AuthedRequest, res) => {
  const user = ensureUserRecord(req.user!);
  const uid = user.uid;
  const quizHistory = store.quizResults
    .filter((r) => (r as QuizSubmissionResult & { uid?: string }).uid === uid)
    .slice(0, 30);
  const examHistory = store.examResults
    .filter((r) => (r as QuizSubmissionResult & { uid?: string }).uid === uid)
    .slice(0, 30);
  const pointsHistory = store.pointsHistory
    .filter((p) => p.uid === uid)
    .slice(0, 50);

  res.json({
    user,
    quizHistory,
    examHistory,
    pointsHistory,
  });
});

app.put('/api/me', requireAuth, (req: AuthedRequest, res) => {
  const user = ensureUserRecord(req.user!);
  const displayName = sanitizeText(req.body?.displayName, 2, 100);
  if (!displayName) {
    res.status(400).json({ error: 'নাম কমপক্ষে ২ অক্ষরের হতে হবে।' });
    return;
  }
  // Explicitly disallow updating points, role, or completed counts from client
  user.displayName = displayName;
  if (typeof req.body?.photoURL === 'string') {
    const url = req.body.photoURL.trim();
    if (!url || /^https:\/\//.test(url)) {
      user.photoURL = url.slice(0, 500);
    }
  }
  user.updatedAt = new Date().toISOString();
  saveStore();
  res.json({ user });
});

// Fetch sanitized quiz questions for a category & level (NO correctIndex sent!)
app.get('/api/quiz/questions', requireAuth, (req: AuthedRequest, res) => {
  const categoryId = sanitizeId(req.query.categoryId);
  const level = Number(req.query.level);

  if (!categoryId || !Number.isInteger(level) || level < 1 || level > store.settings.points.maxLevels) {
    res.status(400).json({ error: 'অবৈধ ক্যাটাগরি অথবা লেভেল।' });
    return;
  }

  const category = store.categories.find((c) => c.id === categoryId && c.isActive);
  if (!category) {
    res.status(404).json({ error: 'ক্যাটাগরি পাওয়া যায়নি।' });
    return;
  }

  const user = ensureUserRecord(req.user!);
  const unlockedLevel = user.unlockedLevels[categoryId] || 1;
  if (level > unlockedLevel && user.role !== 'admin') {
    res.status(403).json({ error: `এই লেভেলটি এখনো লক করা আছে। প্রথমে লেভেল ${unlockedLevel} সম্পন্ন করুন।` });
    return;
  }

  const picked = pickQuestionsForLevel(categoryId, level, store.settings.points.questionsPerLevel);
  const attemptId = `quiz_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  res.json({
    attemptId,
    category,
    level,
    passPercentage: store.settings.points.passPercentageQuiz,
    pointsPerCorrect: store.settings.points.pointsPerCorrectQuiz,
    questions: picked.map(toPublicQuestion),
  });
});

// Secure server-side quiz answer grading & anti-duplicate submission
app.post('/api/quiz/submit', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const user = ensureUserRecord(req.user!);
  const attemptId = sanitizeId(req.body?.attemptId, 128);
  const categoryId = sanitizeId(req.body?.categoryId);
  const level = Number(req.body?.level);
  const answers = req.body?.answers;
  const questionIds = Array.isArray(req.body?.questionIds) ? req.body.questionIds.slice(0, 50) : [];

  if (!attemptId || !categoryId || !Number.isInteger(level) || level < 1 || level > store.settings.points.maxLevels || !answers || typeof answers !== 'object' || questionIds.length === 0) {
    res.status(400).json({ error: 'অবৈধ কুইজ সাবমিশন।' });
    return;
  }

  const attemptKey = `${uid}:${attemptId}`;
  if (store.submittedAttempts[attemptKey]) {
    res.status(409).json({ error: 'এই কুইজটি ইতোমধ্যে জমা দেওয়া হয়েছে (ডুপ্লিকেট সাবমিশন প্রতিরোধিত)।' });
    return;
  }

  const category = store.categories.find((c) => c.id === categoryId);
  if (!category) {
    res.status(404).json({ error: 'ক্যাটাগরি পাওয়া যায়নি।' });
    return;
  }

  const review: AnswerReviewItem[] = [];
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let pointsEarned = 0;

  for (const rawId of questionIds) {
    const qid = sanitizeId(rawId, 128);
    if (!qid) continue;
    const question = store.questions.find((q) => q.id === qid);
    if (!question) continue;

    const rawSelection = (answers as Record<string, unknown>)[qid];
    const selectedIndex = typeof rawSelection === 'number' && Number.isInteger(rawSelection) && rawSelection >= 0 && rawSelection <= 3
      ? rawSelection
      : -1;

    const isCorrect = selectedIndex === question.correctIndex;
    const earned = isCorrect ? (question.points || store.settings.points.pointsPerCorrectQuiz) : 0;

    if (selectedIndex === -1) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      pointsEarned += earned;
    } else {
      wrongCount += 1;
    }

    review.push({
      questionId: question.id,
      questionText: question.questionText,
      options: question.options,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation || '',
      pointsEarned: earned,
    });
  }

  const totalQuestions = review.length;
  if (totalQuestions === 0) {
    res.status(400).json({ error: 'বৈধ প্রশ্ন পাওয়া যায়নি।' });
    return;
  }

  const percentage = Math.round((correctCount / totalQuestions) * 100);
  const passed = percentage >= store.settings.points.passPercentageQuiz;
  const currentUnlocked = user.unlockedLevels[categoryId] || 1;
  let unlockedNextLevel = false;
  let nextUnlockedLevel = currentUnlocked;

  if (passed && level >= currentUnlocked && currentUnlocked < store.settings.points.maxLevels) {
    nextUnlockedLevel = Math.min(store.settings.points.maxLevels, level + 1);
    user.unlockedLevels[categoryId] = nextUnlockedLevel;
    unlockedNextLevel = true;
  }

  if (!user.bestScores[categoryId]) {
    user.bestScores[categoryId] = {};
  }
  const prevBest = user.bestScores[categoryId][String(level)] || 0;
  if (percentage > prevBest) {
    user.bestScores[categoryId][String(level)] = percentage;
  }

  user.totalPoints += pointsEarned;
  user.completedQuizzes += 1;
  user.updatedAt = new Date().toISOString();

  const submittedAt = new Date().toISOString();
  const resultRecord: QuizSubmissionResult & { uid: string } = {
    uid,
    attemptId,
    mode: 'quiz',
    categoryId,
    categoryNameBn: category.nameBn,
    level,
    correctCount,
    wrongCount,
    unansweredCount,
    totalQuestions,
    percentage,
    pointsEarned,
    passed,
    unlockedNextLevel,
    nextUnlockedLevel,
    submittedAt,
    review,
  };

  store.submittedAttempts[attemptKey] = { uid, mode: 'quiz', submittedAt };
  store.quizResults.unshift(resultRecord);
  if (store.quizResults.length > 1000) store.quizResults = store.quizResults.slice(0, 1000);

  if (pointsEarned > 0) {
    store.pointsHistory.unshift({
      id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      uid,
      sourceType: 'quiz',
      sourceId: attemptId,
      titleBn: `${category.nameBn} — লেভেল ${level} কুইজ`,
      points: pointsEarned,
      createdAt: submittedAt,
    });
  }

  saveStore();
  res.json({ result: resultRecord, user });
});

// Start a timed online examination (creates server-tracked session with expiration)
app.post('/api/exams/start', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const examId = sanitizeId(req.body?.examId, 128);
  if (!examId) {
    res.status(400).json({ error: 'পরীক্ষার আইডি সঠিক নয়।' });
    return;
  }
  const exam = store.exams.find((e) => e.id === examId && e.isActive);
  if (!exam) {
    res.status(404).json({ error: 'পরীক্ষাটি পাওয়া যায়নি বা বন্ধ রয়েছে।' });
    return;
  }

  const pool = exam.categoryId === 'all'
    ? store.questions
    : store.questions.filter((q) => q.categoryId === exam.categoryId);

  const selected = shuffleArray(pool.length >= exam.questionCount ? pool : [...pool, ...shuffleArray(store.questions.filter((q) => !pool.includes(q)))])
    .slice(0, Math.min(exam.questionCount, store.questions.length));

  const sessionId = `exam_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
  const startedAtMs = Date.now();
  const expiresAtMs = startedAtMs + exam.durationMinutes * 60 * 1000;

  store.examSessions[sessionId] = {
    sessionId,
    uid,
    examId: exam.id,
    questionIds: selected.map((q) => q.id),
    startedAtMs,
    expiresAtMs,
    submitted: false,
  };
  saveStore();

  res.json({
    sessionId,
    exam,
    startedAt: new Date(startedAtMs).toISOString(),
    expiresAt: new Date(expiresAtMs).toISOString(),
    durationSeconds: exam.durationMinutes * 60,
    questions: selected.map(toPublicQuestion),
  });
});

// Submit a timed online exam with server-side grading & duplicate guard
app.post('/api/exams/submit', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const user = ensureUserRecord(req.user!);
  const sessionId = sanitizeId(req.body?.sessionId, 128);
  const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
  const autoSubmitted = Boolean(req.body?.autoSubmitted);

  if (!sessionId) {
    res.status(400).json({ error: 'পরীক্ষার সেশন পাওয়া যায়নি।' });
    return;
  }

  const session = store.examSessions[sessionId];
  if (!session || session.uid !== uid) {
    res.status(404).json({ error: 'বৈধ পরীক্ষার সেশন পাওয়া যায়নি।' });
    return;
  }

  if (session.submitted) {
    res.status(409).json({ error: 'এই পরীক্ষাটি ইতোমধ্যে জমা দেওয়া হয়েছে।' });
    return;
  }

  const exam = store.exams.find((e) => e.id === session.examId);
  if (!exam) {
    res.status(404).json({ error: 'পরীক্ষার তথ্য পাওয়া যায়নি।' });
    return;
  }

  const nowMs = Date.now();
  const timeTakenSeconds = Math.min(
    exam.durationMinutes * 60,
    Math.max(1, Math.round((nowMs - session.startedAtMs) / 1000))
  );

  session.submitted = true;
  const review: AnswerReviewItem[] = [];
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let pointsEarned = 0;

  for (const qid of session.questionIds) {
    const question = store.questions.find((q) => q.id === qid);
    if (!question) continue;
    const rawSelection = (answers as Record<string, unknown>)[qid];
    const selectedIndex = typeof rawSelection === 'number' && Number.isInteger(rawSelection) && rawSelection >= 0 && rawSelection <= 3
      ? rawSelection
      : -1;

    const isCorrect = selectedIndex === question.correctIndex;
    const earned = isCorrect ? exam.pointsPerCorrect : 0;

    if (selectedIndex === -1) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      pointsEarned += earned;
    } else {
      wrongCount += 1;
    }

    review.push({
      questionId: question.id,
      questionText: question.questionText,
      options: question.options,
      selectedIndex,
      correctIndex: question.correctIndex,
      isCorrect,
      explanation: question.explanation || '',
      pointsEarned: earned,
    });
  }

  const totalQuestions = review.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const passed = percentage >= exam.passPercentage;

  user.totalPoints += pointsEarned;
  user.completedExams += 1;
  user.updatedAt = new Date().toISOString();

  const submittedAt = new Date().toISOString();
  const category = store.categories.find((c) => c.id === exam.categoryId);

  const resultRecord: QuizSubmissionResult & { uid: string } = {
    uid,
    attemptId: sessionId,
    mode: 'exam',
    categoryId: exam.categoryId,
    categoryNameBn: category ? category.nameBn : 'সকল বিষয়',
    examId: exam.id,
    examTitleBn: exam.titleBn,
    correctCount,
    wrongCount,
    unansweredCount,
    totalQuestions,
    percentage,
    pointsEarned,
    passed,
    unlockedNextLevel: false,
    timeTakenSeconds,
    autoSubmitted: autoSubmitted || nowMs > session.expiresAtMs + 5000,
    submittedAt,
    review,
  };

  store.submittedAttempts[`${uid}:${sessionId}`] = { uid, mode: 'exam', submittedAt };
  store.examResults.unshift(resultRecord);
  if (store.examResults.length > 1000) store.examResults = store.examResults.slice(0, 1000);

  if (pointsEarned > 0) {
    store.pointsHistory.unshift({
      id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      uid,
      sourceType: 'exam',
      sourceId: sessionId,
      titleBn: `পরীক্ষা: ${exam.titleBn}`,
      points: pointsEarned,
      createdAt: submittedAt,
    });
  }

  saveStore();
  res.json({ result: resultRecord, user });
});

// ---- Withdrawal / Payout Routes ----

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = ['bkash', 'nagad', 'rocket', 'bank'];
const PAYMENT_METHOD_LABELS_BN: Record<PaymentMethod, string> = {
  bkash: 'বিকাশ (bKash)',
  nagad: 'নগদ (Nagad)',
  rocket: 'রকেট (Rocket)',
  bank: 'ব্যাংক ট্রান্সফার',
};

function sanitizeBDMobile(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.replace(/[\s\-]/g, '').trim();
  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned.slice(3);
  }
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned.slice(2);
  }
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

app.get('/api/withdrawals', requireAuth, (req: AuthedRequest, res) => {
  const uid = req.user!.uid;
  const user = ensureUserRecord(req.user!);
  const withdrawals = store.withdrawals
    .filter((w) => w.uid === uid)
    .slice(0, 50);

  const p = store.settings.points;
  res.json({
    withdrawals,
    balancePoints: user.totalPoints,
    config: {
      paymentFeaturesEnabled: Boolean(p.paymentFeaturesEnabled),
      pointsPerTaka: Math.max(1, Number(p.pointsPerTaka || 10)),
      minWithdrawPoints: Math.max(10, Number(p.minWithdrawPoints || 500)),
      maxWithdrawPoints: Math.max(100, Number(p.maxWithdrawPoints || 50000)),
      enabledPaymentMethods: Array.isArray(p.enabledPaymentMethods) && p.enabledPaymentMethods.length
        ? p.enabledPaymentMethods
        : ALLOWED_PAYMENT_METHODS,
      withdrawNoticeBn: p.withdrawNoticeBn || '',
    },
  });
});

app.post('/api/withdrawals', requireAuth, (req: AuthedRequest, res) => {
  const p = store.settings.points;
  if (!p.paymentFeaturesEnabled) {
    res.status(403).json({ error: 'বর্তমানে টাকা উত্তোলন সুবিধা সাময়িকভাবে বন্ধ রয়েছে।' });
    return;
  }

  const uid = req.user!.uid;
  const user = ensureUserRecord(req.user!);
  const methodRaw = typeof req.body?.method === 'string' ? req.body.method.trim().toLowerCase() : '';
  if (!ALLOWED_PAYMENT_METHODS.includes(methodRaw as PaymentMethod)) {
    res.status(400).json({ error: 'বৈধ পেমেন্ট মাধ্যম নির্বাচন করুন (বিকাশ, নগদ, রকেট বা ব্যাংক)।' });
    return;
  }
  const method = methodRaw as PaymentMethod;
  const enabledMethods = Array.isArray(p.enabledPaymentMethods) && p.enabledPaymentMethods.length
    ? p.enabledPaymentMethods
    : ALLOWED_PAYMENT_METHODS;
  if (!enabledMethods.includes(method)) {
    res.status(400).json({ error: `${PAYMENT_METHOD_LABELS_BN[method]} মাধ্যমটি বর্তমানে বন্ধ রয়েছে।` });
    return;
  }

  const pointsRequested = Number(req.body?.pointsRequested);
  const pointsPerTaka = Math.max(1, Number(p.pointsPerTaka || 10));
  const minPoints = Math.max(10, Number(p.minWithdrawPoints || 500));
  const maxPoints = Math.max(minPoints, Number(p.maxWithdrawPoints || 50000));

  if (!Number.isInteger(pointsRequested) || pointsRequested < minPoints || pointsRequested > maxPoints) {
    res.status(400).json({
      error: `ন্যূনতম ${minPoints} পয়েন্ট থেকে সর্বোচ্চ ${maxPoints} পয়েন্টের মধ্যে পূর্ণসংখ্যা দিন।`,
    });
    return;
  }

  const activePendingCount = store.withdrawals.filter((w) => w.uid === uid && w.status === 'pending').length;
  if (activePendingCount >= 3) {
    res.status(429).json({ error: 'আপনার ইতোমধ্যে ৩টি অনুরোধ অপেক্ষমাণ আছে। সেগুলো সম্পন্ন হওয়ার পর আবার চেষ্টা করুন।' });
    return;
  }

  if (user.totalPoints < pointsRequested) {
    res.status(400).json({ error: 'আপনার অ্যাকাউন্টে পর্যাপ্ত পয়েন্ট নেই।' });
    return;
  }

  let accountNumber = '';
  let accountType: 'personal' | 'agent' | undefined;
  let accountName: string | undefined;
  let bankName: string | undefined;
  let branchName: string | undefined;
  let routingNumber: string | undefined;

  if (method === 'bank') {
    const cleanBank = sanitizeText(req.body?.bankName, 2, 120);
    const cleanAccName = sanitizeText(req.body?.accountName, 2, 120);
    const rawAccNum = typeof req.body?.accountNumber === 'string'
      ? req.body.accountNumber.replace(/[\s\-]/g, '').trim()
      : '';
    if (!cleanBank || !cleanAccName || !/^[0-9A-Za-z]{6,30}$/.test(rawAccNum)) {
      res.status(400).json({ error: 'ব্যাংকের নাম, অ্যাকাউন্টধারীর নাম এবং সঠিক অ্যাকাউন্ট নম্বর দিন।' });
      return;
    }
    bankName = cleanBank;
    accountName = cleanAccName;
    accountNumber = rawAccNum;
    const rawBranch = typeof req.body?.branchName === 'string' ? req.body.branchName.trim().slice(0, 120) : '';
    const rawRouting = typeof req.body?.routingNumber === 'string' ? req.body.routingNumber.replace(/[\s\-]/g, '').trim() : '';
    if (rawBranch) branchName = rawBranch;
    if (rawRouting) {
      if (!/^\d{6,12}$/.test(rawRouting)) {
        res.status(400).json({ error: 'রাউটিং নম্বর সঠিক নয় (শুধুমাত্র ৬–১২ সংখ্যার অংক)।' });
        return;
      }
      routingNumber = rawRouting;
    }
  } else {
    const bdPhone = sanitizeBDMobile(req.body?.accountNumber);
    if (!bdPhone) {
      res.status(400).json({ error: 'সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
      return;
    }
    accountNumber = bdPhone;
    const rawType = typeof req.body?.accountType === 'string' ? req.body.accountType.trim().toLowerCase() : 'personal';
    if (rawType !== 'personal' && rawType !== 'agent') {
      res.status(400).json({ error: 'অ্যাকাউন্টের ধরন পার্সোনাল বা এজেন্ট হতে হবে।' });
      return;
    }
    accountType = rawType;
  }

  // Server-authoritative BDT calculation (never trust client-sent amount)
  const amountBdt = Math.round((pointsRequested / pointsPerTaka) * 100) / 100;
  const now = new Date().toISOString();
  const withdrawalId = `wd_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

  // Atomic synchronous balance deduction before persistence
  user.totalPoints -= pointsRequested;
  user.updatedAt = now;

  const record: WithdrawalRequest = {
    id: withdrawalId,
    uid,
    userDisplayName: user.displayName,
    userEmail: user.email,
    method,
    accountNumber,
    ...(accountType ? { accountType } : {}),
    ...(accountName ? { accountName } : {}),
    ...(bankName ? { bankName } : {}),
    ...(branchName ? { branchName } : {}),
    ...(routingNumber ? { routingNumber } : {}),
    pointsRequested,
    amountBdt,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  store.withdrawals.unshift(record);
  if (store.withdrawals.length > 2000) store.withdrawals = store.withdrawals.slice(0, 2000);

  store.pointsHistory.unshift({
    id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    uid,
    sourceType: 'withdrawal',
    sourceId: withdrawalId,
    titleBn: `উত্তোলন অনুরোধ (${PAYMENT_METHOD_LABELS_BN[method]} · ৳${amountBdt})`,
    points: -pointsRequested,
    createdAt: now,
  });

  saveStore();
  res.status(201).json({ withdrawal: record, user });
});

// ---- Protected Admin API Routes ----

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const enrichedWithdrawals = store.withdrawals.slice(0, 200).map((w) => ({
    ...w,
    userCurrentPoints: store.users[w.uid]?.totalPoints ?? 0,
  }));

  const summary = store.withdrawals.reduce(
    (acc, w) => {
      if (w.status === 'pending') {
        acc.pendingCount += 1;
        acc.pendingBdt += Number(w.amountBdt) || 0;
      } else if (w.status === 'approved') {
        acc.approvedCount += 1;
        acc.approvedBdt += Number(w.amountBdt) || 0;
      } else if (w.status === 'paid') {
        acc.paidCount += 1;
        acc.paidBdt += Number(w.amountBdt) || 0;
      } else if (w.status === 'rejected') {
        acc.rejectedCount += 1;
        acc.refundedPoints += Number(w.pointsRequested) || 0;
      }
      return acc;
    },
    {
      pendingCount: 0,
      pendingBdt: 0,
      approvedCount: 0,
      approvedBdt: 0,
      paidCount: 0,
      paidBdt: 0,
      rejectedCount: 0,
      refundedPoints: 0,
    }
  );
  summary.pendingBdt = Math.round(summary.pendingBdt * 100) / 100;
  summary.approvedBdt = Math.round(summary.approvedBdt * 100) / 100;
  summary.paidBdt = Math.round(summary.paidBdt * 100) / 100;

  res.json({
    categories: store.categories.sort((a, b) => a.order - b.order),
    questions: store.questions,
    exams: store.exams,
    users: Object.values(store.users).sort((a, b) => b.totalPoints - a.totalPoints),
    quizResults: store.quizResults.slice(0, 100),
    examResults: store.examResults.slice(0, 100),
    withdrawals: enrichedWithdrawals,
    withdrawalSummary: summary,
    contactMessages: store.contactMessages.slice(0, 100),
    settings: store.settings,
  });
});

// Admin review withdrawal request (strict transition & single-refund guard)
app.post('/api/admin/withdrawals/:id/review', requireAdmin, (req: AuthedRequest, res) => {
  const id = sanitizeId(req.params.id, 128);
  const idx = store.withdrawals.findIndex((w) => w.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'উত্তোলন অনুরোধটি পাওয়া যায়নি।' });
    return;
  }

  const nextStatusRaw = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
  const allowedNext: WithdrawalStatus[] = ['approved', 'paid', 'rejected'];
  if (!allowedNext.includes(nextStatusRaw as WithdrawalStatus)) {
    res.status(400).json({ error: 'অবৈধ স্ট্যাটাস।' });
    return;
  }
  const nextStatus = nextStatusRaw as WithdrawalStatus;
  const withdrawal = store.withdrawals[idx];

  // Enforce strict state machine transitions to prevent double refunds or re-opening paid requests
  if (withdrawal.status === 'paid' || withdrawal.status === 'rejected') {
    res.status(409).json({ error: 'এই অনুরোধটি ইতোমধ্যে চূড়ান্তভাবে নিষ্পত্তি হয়েছে।' });
    return;
  }
  if (withdrawal.status === 'approved' && nextStatus !== 'paid' && nextStatus !== 'rejected') {
    res.status(409).json({ error: 'অনুমোদিত অনুরোধটি শুধুমাত্র "পরিশোধিত" বা "বাতিল" করা যাবে।' });
    return;
  }

  const transactionRef = typeof req.body?.transactionRef === 'string' ? req.body.transactionRef.trim().slice(0, 120) : '';
  const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 300) : '';
  const now = new Date().toISOString();

  withdrawal.status = nextStatus;
  if (transactionRef) withdrawal.transactionRef = transactionRef;
  if (adminNote) withdrawal.adminNote = adminNote;
  withdrawal.reviewedBy = req.user?.email || req.user?.uid || 'admin';
  withdrawal.reviewedAt = now;
  withdrawal.updatedAt = now;

  const targetUser = store.users[withdrawal.uid];

  // Refund points exactly once when transitioning from pending/approved -> rejected
  if (nextStatus === 'rejected') {
    if (targetUser) {
      targetUser.totalPoints += withdrawal.pointsRequested;
      targetUser.updatedAt = now;
    }
    store.pointsHistory.unshift({
      id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      uid: withdrawal.uid,
      sourceType: 'withdrawal_refund',
      sourceId: withdrawal.id,
      titleBn: `উত্তোলন বাতিল রিফান্ড (${PAYMENT_METHOD_LABELS_BN[withdrawal.method]})`,
      points: withdrawal.pointsRequested,
      createdAt: now,
    });
  } else if (nextStatus === 'paid') {
    // Record a 0-point confirmation entry (points were already deducted at request creation)
    const refLabel = withdrawal.transactionRef ? ` · TrxID: ${withdrawal.transactionRef}` : '';
    store.pointsHistory.unshift({
      id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      uid: withdrawal.uid,
      sourceType: 'withdrawal',
      sourceId: withdrawal.id,
      titleBn: `টাকা পরিশোধিত (${PAYMENT_METHOD_LABELS_BN[withdrawal.method]} · ৳${withdrawal.amountBdt}${refLabel})`,
      points: 0,
      createdAt: now,
    });
  }

  saveStore();
  res.json({
    withdrawal: { ...withdrawal, userCurrentPoints: targetUser?.totalPoints ?? 0 },
    user: targetUser || null,
  });
});

// Questions CRUD
app.post('/api/admin/questions', requireAdmin, (req, res) => {
  const categoryId = sanitizeId(req.body?.categoryId);
  const level = Number(req.body?.level);
  const questionText = sanitizeText(req.body?.questionText, 5, 500);
  const options = req.body?.options;
  const correctIndex = Number(req.body?.correctIndex);
  const explanation = sanitizeText(req.body?.explanation || '', 0, 500) || '';
  const points = Number(req.body?.points ?? store.settings.points.pointsPerCorrectQuiz);

  if (
    !categoryId ||
    !Number.isInteger(level) || level < 1 || level > 100 ||
    !questionText ||
    !Array.isArray(options) || options.length !== 4 ||
    options.some((o) => typeof o !== 'string' || !o.trim() || o.length > 250) ||
    !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3 ||
    !Number.isFinite(points) || points < 1 || points > 100
  ) {
    res.status(400).json({ error: 'প্রশ্নের সকল তথ্য সঠিকভাবে পূরণ করুন।' });
    return;
  }

  const newQ: QuizQuestionAdmin = {
    id: `q_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    categoryId,
    level,
    questionText,
    options: [options[0].trim(), options[1].trim(), options[2].trim(), options[3].trim()],
    correctIndex,
    explanation,
    points: Math.round(points),
    createdAt: new Date().toISOString(),
  };

  store.questions.unshift(newQ);
  saveStore();
  res.status(201).json({ question: newQ });
});

app.put('/api/admin/questions/:id', requireAdmin, (req, res) => {
  const id = sanitizeId(req.params.id, 128);
  const idx = store.questions.findIndex((q) => q.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'প্রশ্নটি পাওয়া যায়নি।' });
    return;
  }
  const existing = store.questions[idx];
  const categoryId = sanitizeId(req.body?.categoryId) ?? existing.categoryId;
  const level = Number(req.body?.level ?? existing.level);
  const questionText = sanitizeText(req.body?.questionText, 5, 500) ?? existing.questionText;
  const options = Array.isArray(req.body?.options) && req.body.options.length === 4 ? req.body.options : existing.options;
  const correctIndex = Number(req.body?.correctIndex ?? existing.correctIndex);
  const explanation = typeof req.body?.explanation === 'string' ? req.body.explanation.trim().slice(0, 500) : existing.explanation;
  const points = Number(req.body?.points ?? existing.points);

  if (!Number.isInteger(level) || level < 1 || level > 100 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
    res.status(400).json({ error: 'লেভেল বা সঠিক উত্তরের মান সঠিক নয়।' });
    return;
  }

  store.questions[idx] = {
    ...existing,
    categoryId,
    level,
    questionText,
    options: [String(options[0]).trim(), String(options[1]).trim(), String(options[2]).trim(), String(options[3]).trim()],
    correctIndex,
    explanation,
    points: Math.max(1, Math.min(100, Math.round(points))),
  };
  saveStore();
  res.json({ question: store.questions[idx] });
});

app.delete('/api/admin/questions/:id', requireAdmin, (req, res) => {
  const id = sanitizeId(req.params.id, 128);
  const before = store.questions.length;
  store.questions = store.questions.filter((q) => q.id !== id);
  if (store.questions.length === before) {
    res.status(404).json({ error: 'প্রশ্নটি পাওয়া যায়নি।' });
    return;
  }
  saveStore();
  res.json({ success: true });
});

// Categories CRUD
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const id = sanitizeId(req.body?.id || `cat-${Date.now()}`);
  const nameBn = sanitizeText(req.body?.nameBn, 2, 100);
  if (!id || !nameBn) {
    res.status(400).json({ error: 'ক্যাটাগরির নাম ও আইডি সঠিক হতে হবে।' });
    return;
  }
  const nameEn = sanitizeText(req.body?.nameEn || nameBn, 2, 100) || nameBn;
  const descriptionBn = sanitizeText(req.body?.descriptionBn || '', 0, 300) || '';
  const accentHex = typeof req.body?.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(req.body.accentHex) ? req.body.accentHex : '#2563EB';
  const iconKey = sanitizeId(req.body?.iconKey || 'lightbulb', 32) || 'lightbulb';
  if (store.categories.some((c) => c.id === id)) {
    res.status(409).json({ error: 'এই আইডির ক্যাটাগরি ইতোমধ্যে রয়েছে।' });
    return;
  }
  const cat: QuizCategory = {
    id,
    nameBn,
    nameEn,
    descriptionBn,
    accentHex,
    iconKey,
    order: store.categories.length + 1,
    isActive: true,
  };
  store.categories.push(cat);
  saveStore();
  res.status(201).json({ category: cat });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = sanitizeId(req.params.id);
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'ক্যাটাগরি পাওয়া যায়নি।' });
    return;
  }
  const existing = store.categories[idx];
  store.categories[idx] = {
    ...existing,
    nameBn: sanitizeText(req.body?.nameBn, 2, 100) ?? existing.nameBn,
    descriptionBn: typeof req.body?.descriptionBn === 'string' ? req.body.descriptionBn.trim().slice(0, 300) : existing.descriptionBn,
    isActive: typeof req.body?.isActive === 'boolean' ? req.body.isActive : existing.isActive,
  };
  saveStore();
  res.json({ category: store.categories[idx] });
});

// Exams CRUD
app.post('/api/admin/exams', requireAdmin, (req, res) => {
  const titleBn = sanitizeText(req.body?.titleBn, 3, 120);
  const descriptionBn = sanitizeText(req.body?.descriptionBn || '', 0, 400) || '';
  const categoryId = sanitizeId(req.body?.categoryId || 'all') || 'all';
  const durationMinutes = Number(req.body?.durationMinutes);
  const questionCount = Number(req.body?.questionCount);
  const passPercentage = Number(req.body?.passPercentage ?? 60);
  const pointsPerCorrect = Number(req.body?.pointsPerCorrect ?? 15);

  if (!titleBn || !Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 180 || !Number.isInteger(questionCount) || questionCount < 1 || questionCount > 100) {
    res.status(400).json({ error: 'পরীক্ষার তথ্য সঠিকভাবে পূরণ করুন।' });
    return;
  }

  const exam: ExamConfig = {
    id: `exam_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    titleBn,
    descriptionBn,
    categoryId,
    durationMinutes,
    questionCount,
    passPercentage: Math.max(10, Math.min(100, Math.round(passPercentage))),
    pointsPerCorrect: Math.max(1, Math.min(100, Math.round(pointsPerCorrect))),
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  store.exams.unshift(exam);
  saveStore();
  res.status(201).json({ exam });
});

app.delete('/api/admin/exams/:id', requireAdmin, (req, res) => {
  const id = sanitizeId(req.params.id, 128);
  store.exams = store.exams.filter((e) => e.id !== id);
  saveStore();
  res.json({ success: true });
});

// Admin user points adjustment
app.post('/api/admin/users/:uid/adjust-points', requireAdmin, (req, res) => {
  const targetUid = sanitizeId(req.params.uid, 128);
  const delta = Number(req.body?.delta);
  const reason = sanitizeText(req.body?.reason, 2, 160) || 'অ্যাডমিন পয়েন্ট সমন্বয়';

  if (!targetUid || !store.users[targetUid] || !Number.isFinite(delta) || Math.abs(delta) > 10000) {
    res.status(400).json({ error: 'ব্যবহারকারী বা পয়েন্টের পরিমাণ সঠিক নয়।' });
    return;
  }

  const target = store.users[targetUid];
  target.totalPoints = Math.max(0, target.totalPoints + Math.round(delta));
  target.updatedAt = new Date().toISOString();

  store.pointsHistory.unshift({
    id: `pt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    uid: targetUid,
    sourceType: 'admin_adjustment',
    sourceId: 'admin',
    titleBn: reason,
    points: Math.round(delta),
    createdAt: new Date().toISOString(),
  });

  saveStore();
  res.json({ user: target });
});

// Site, points & ad settings update
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (typeof body.siteName === 'string' && body.siteName.trim()) {
    store.settings.siteName = body.siteName.trim().slice(0, 60);
  }
  if (typeof body.taglineBn === 'string') {
    store.settings.taglineBn = body.taglineBn.trim().slice(0, 160);
  }
  if (typeof body.supportEmail === 'string' && body.supportEmail.trim()) {
    store.settings.supportEmail = body.supportEmail.trim().slice(0, 150);
  }
  if (typeof body.announcementBn === 'string') {
    store.settings.announcementBn = body.announcementBn.trim().slice(0, 300);
  }
  if (typeof body.maintenanceMode === 'boolean') {
    store.settings.maintenanceMode = body.maintenanceMode;
  }
  if (body.points && typeof body.points === 'object') {
    const p = body.points;
    const prev = store.settings.points;
    const rawMethods = Array.isArray(p.enabledPaymentMethods)
      ? p.enabledPaymentMethods.filter((m: unknown): m is PaymentMethod =>
          typeof m === 'string' && ALLOWED_PAYMENT_METHODS.includes(m as PaymentMethod)
        )
      : prev.enabledPaymentMethods;
    const nextMin = Math.max(10, Math.min(100000, Math.round(Number(p.minWithdrawPoints ?? prev.minWithdrawPoints ?? 500))));
    const nextMax = Math.max(nextMin, Math.min(1000000, Math.round(Number(p.maxWithdrawPoints ?? prev.maxWithdrawPoints ?? 50000))));
    store.settings.points = {
      pointsPerCorrectQuiz: Math.max(1, Math.min(100, Number(p.pointsPerCorrectQuiz ?? prev.pointsPerCorrectQuiz))),
      pointsPerCorrectExam: Math.max(1, Math.min(100, Number(p.pointsPerCorrectExam ?? prev.pointsPerCorrectExam))),
      passPercentageQuiz: Math.max(10, Math.min(100, Number(p.passPercentageQuiz ?? prev.passPercentageQuiz))),
      passPercentageExam: Math.max(10, Math.min(100, Number(p.passPercentageExam ?? prev.passPercentageExam))),
      questionsPerLevel: Math.max(3, Math.min(25, Number(p.questionsPerLevel ?? prev.questionsPerLevel))),
      maxLevels: Math.max(10, Math.min(100, Number(p.maxLevels ?? prev.maxLevels))),
      paymentFeaturesEnabled: typeof p.paymentFeaturesEnabled === 'boolean' ? p.paymentFeaturesEnabled : prev.paymentFeaturesEnabled,
      pointsPerTaka: Math.max(1, Math.min(10000, Math.round(Number(p.pointsPerTaka ?? prev.pointsPerTaka ?? 10)))),
      minWithdrawPoints: nextMin,
      maxWithdrawPoints: nextMax,
      enabledPaymentMethods: rawMethods.length ? rawMethods : ALLOWED_PAYMENT_METHODS,
      withdrawNoticeBn: typeof p.withdrawNoticeBn === 'string' ? p.withdrawNoticeBn.trim().slice(0, 400) : (prev.withdrawNoticeBn || ''),
    };
  }
  if (body.ads && typeof body.ads === 'object') {
    const a = body.ads;
    store.settings.ads = {
      adverticaEnabled: Boolean(a.adverticaEnabled ?? store.settings.ads.adverticaEnabled),
      adverticaRedirectEnabled: Boolean(a.adverticaRedirectEnabled ?? store.settings.ads.adverticaRedirectEnabled ?? false),
      adverticaDirectLinkEnabled: Boolean(a.adverticaDirectLinkEnabled ?? store.settings.ads.adverticaDirectLinkEnabled ?? true),
      adsterraBannerEnabled: Boolean(a.adsterraBannerEnabled ?? store.settings.ads.adsterraBannerEnabled ?? true),
      adsterraRectEnabled: Boolean(a.adsterraRectEnabled ?? store.settings.ads.adsterraRectEnabled ?? true),
      adsterraNativeEnabled: Boolean(a.adsterraNativeEnabled ?? store.settings.ads.adsterraNativeEnabled ?? true),
      adsterraPopunderEnabled: Boolean(a.adsterraPopunderEnabled ?? store.settings.ads.adsterraPopunderEnabled ?? true),
      quizInterstitialEnabled: Boolean(a.quizInterstitialEnabled ?? store.settings.ads.quizInterstitialEnabled ?? true),
      startioEnabled: Boolean(a.startioEnabled ?? store.settings.ads.startioEnabled),
      startioAppId: typeof a.startioAppId === 'string' && /^\d{5,16}$/.test(a.startioAppId.trim()) ? a.startioAppId.trim() : store.settings.ads.startioAppId,
      showOnHome: Boolean(a.showOnHome ?? store.settings.ads.showOnHome),
      showOnDashboard: Boolean(a.showOnDashboard ?? store.settings.ads.showOnDashboard),
      showOnCategories: Boolean(a.showOnCategories ?? store.settings.ads.showOnCategories),
      showOnResult: Boolean(a.showOnResult ?? store.settings.ads.showOnResult),
      showOnLeaderboard: Boolean(a.showOnLeaderboard ?? store.settings.ads.showOnLeaderboard),
    };
  }
  saveStore();
  res.json({ settings: store.settings });
});

// ---- Start Server with Vite Middleware in Dev / Static Dist in Prod ----
async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QUIZ EARN server running on http://0.0.0.0:${PORT} (project: ${FIREBASE_PROJECT_ID})`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
