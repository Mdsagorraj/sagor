export type PageRoute =
  | 'home'
  | 'auth'
  | 'dashboard'
  | 'categories'
  | 'levels'
  | 'quiz'
  | 'exams'
  | 'exam-play'
  | 'result'
  | 'leaderboard'
  | 'profile'
  | 'points-history'
  | 'withdraw'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'admin';

export interface QuizCategory {
  id: string;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  iconKey: string;
  accentHex: string;
  order: number;
  isActive: boolean;
  questionCount?: number;
}

export interface QuizQuestionPublic {
  id: string;
  categoryId: string;
  level: number;
  questionText: string;
  options: [string, string, string, string];
  points: number;
}

export interface QuizQuestionAdmin extends QuizQuestionPublic {
  correctIndex: number;
  explanation: string;
  createdAt?: string;
}

export interface LevelConfig {
  level: number;
  titleBn: string;
  requiredScorePercent: number;
  questionCount: number;
  pointsPerCorrect: number;
}

export interface ExamConfig {
  id: string;
  titleBn: string;
  descriptionBn: string;
  categoryId: string; // 'all' or specific categoryId
  durationMinutes: number;
  questionCount: number;
  passPercentage: number;
  pointsPerCorrect: number;
  isActive: boolean;
  createdAt?: string;
}

export interface AnswerReviewItem {
  questionId: string;
  questionText: string;
  options: [string, string, string, string];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  pointsEarned: number;
}

export interface QuizSubmissionResult {
  attemptId: string;
  mode: 'quiz' | 'exam';
  categoryId: string;
  categoryNameBn: string;
  level?: number;
  examId?: string;
  examTitleBn?: string;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  totalQuestions: number;
  percentage: number;
  pointsEarned: number;
  passed: boolean;
  unlockedNextLevel: boolean;
  nextUnlockedLevel?: number;
  timeTakenSeconds?: number;
  autoSubmitted?: boolean;
  submittedAt: string;
  review: AnswerReviewItem[];
}

export interface UserStats {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: 'user' | 'admin';
  totalPoints: number;
  completedQuizzes: number;
  completedExams: number;
  unlockedLevels: Record<string, number>;
  bestScores: Record<string, Record<string, number>>; // categoryId -> level -> percent
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL?: string;
  totalPoints: number;
  completedQuizzes: number;
  completedExams: number;
  highestLevel: number;
  updatedAt: string;
}

export type PaymentMethod = 'bkash' | 'nagad' | 'rocket' | 'bank';

export type WithdrawalStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export interface WithdrawalRequest {
  id: string;
  uid: string;
  userDisplayName: string;
  userEmail: string;
  method: PaymentMethod;
  accountNumber: string;
  accountType?: 'personal' | 'agent';
  accountName?: string;
  bankName?: string;
  branchName?: string;
  routingNumber?: string;
  pointsRequested: number;
  amountBdt: number;
  status: WithdrawalStatus;
  transactionRef?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  userCurrentPoints?: number;
}

export interface PointsHistoryEntry {
  id: string;
  uid: string;
  sourceType: 'quiz' | 'exam' | 'admin_adjustment' | 'withdrawal' | 'withdrawal_refund';
  sourceId: string;
  titleBn: string;
  points: number;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface PointSettings {
  pointsPerCorrectQuiz: number;
  pointsPerCorrectExam: number;
  passPercentageQuiz: number;
  passPercentageExam: number;
  questionsPerLevel: number;
  maxLevels: number;
  paymentFeaturesEnabled: boolean;
  pointsPerTaka: number;
  minWithdrawPoints: number;
  maxWithdrawPoints: number;
  enabledPaymentMethods: PaymentMethod[];
  withdrawNoticeBn: string;
}

export interface AdSettings {
  adverticaEnabled: boolean;
  adverticaRedirectEnabled?: boolean;
  adverticaDirectLinkEnabled?: boolean;
  adsterraBannerEnabled?: boolean;
  adsterraRectEnabled?: boolean;
  adsterraNativeEnabled?: boolean;
  adsterraPopunderEnabled?: boolean;
  quizInterstitialEnabled?: boolean;
  startioEnabled: boolean;
  startioAppId: string;
  showOnHome: boolean;
  showOnDashboard: boolean;
  showOnCategories: boolean;
  showOnResult: boolean;
  showOnLeaderboard: boolean;
}

export interface SiteSettings {
  siteName: string;
  taglineBn: string;
  supportEmail: string;
  announcementBn: string;
  maintenanceMode: boolean;
  points: PointSettings;
  ads: AdSettings;
}
