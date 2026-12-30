import type { ExamSession } from "./session";
import type {
  ExamOption,
  ExamQuestion,
  Lang,
  Localized,
  MediaAsset,
  QuestionKind,
  QuestionType,
} from "./types";

/** ISO-8601 date/time string on the wire (JSON responses). */
export type IsoDate = string;

export interface MobileUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  emailVerified: boolean;
}

export interface MobileSettings {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  dailyGoal: number;
  examDate: IsoDate | null;
  examReminderEnabled: boolean;
  examReminderDays: number;
  streakReminderEnabled: boolean;
  darkMode: boolean;
}

export interface MobilePremiumStatus {
  active: boolean;
  unlimited: boolean;
  expiresAt: IsoDate | null;
  source: "stripe" | "manual" | null;
  entitlementId: string | null;
}

export interface MobileModuleAccess {
  hasPremium: boolean;
  bypass: boolean;
  accessible: Record<string, boolean>;
}

export interface MobileSessionInfo {
  createdAt: IsoDate;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface MobileSiteFlags {
  registrationEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  announcementEnabled: boolean;
  announcement: string | null;
  emailVerificationEnabled: boolean;
}

/** Public, unauthenticated flags used by auth and maintenance screens. */
export interface MobileConfig {
  registrationEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  announcement: string | null;
  googleEnabled: boolean;
  captchaEnabled: boolean;
  captchaSiteKey: string | null;
  emailConfigured: boolean;
  defaultUiLanguage: Lang;
  defaultQuestionLanguage: Lang;
}

export interface MePayload {
  user: MobileUser;
  settings: MobileSettings;
  premium: MobilePremiumStatus;
  access: MobileModuleAccess;
  session: MobileSessionInfo;
  site: MobileSiteFlags;
}

export interface ModuleStatPayload {
  code: string;
  label: string;
  color: string | null;
  icon: string | null;
  answered: number;
  correct: number;
  totalQuestions: number;
  accuracy: number;
}

export interface RecentAttemptPayload {
  id: string;
  score: number;
  total: number;
  passed: boolean;
  startedAt: IsoDate;
  mode: string;
  examType: string;
}

export interface SubmoduleProgressPayload {
  total: number;
  seen: number;
  mastered: number;
  percent: number;
  completed: boolean;
  accuracy: number;
}

export interface ModuleProgressPayload {
  total: number;
  seen: number;
  mastered: number;
  percent: number;
  completedSubmodules: number;
  totalSubmodules: number;
  completed: boolean;
}

export interface LearningProgressPayload {
  byModule: Record<string, ModuleProgressPayload>;
  bySubmodule: Record<string, SubmoduleProgressPayload>;
}

export interface ProgressOverviewPayload {
  totalAnswered: number;
  totalCorrect: number;
  distinctSeen: number;
  overallAccuracy: number;
  dueCount: number;
  moduleStats: ModuleStatPayload[];
  recentAttempts: RecentAttemptPayload[];
}

export interface DashboardPayload {
  overview: ProgressOverviewPayload;
  learning: LearningProgressPayload;
  streak: number;
  dailyCount: number;
  settings: MobileSettings;
  premium: MobilePremiumStatus;
  access: MobileModuleAccess;
}

export type ProgressPayload = DashboardPayload;

export interface SubmoduleSummaryPayload {
  id: string;
  code: string;
  label: string;
  questionCount: number;
  examQuota: number;
  hasTheory?: boolean;
}

export interface ModuleSummaryPayload {
  id: string;
  code: string;
  icon: string | null;
  color: string | null;
  isPremium: boolean;
  label: string;
  description: string;
  questionCount: number;
  submodules: SubmoduleSummaryPayload[];
  accessible?: boolean;
}

export interface ModulesPayload {
  modules: ModuleSummaryPayload[];
  learning: LearningProgressPayload;
  moduleStats: ModuleStatPayload[];
  access: MobileModuleAccess;
}

export interface ModuleDetailPayload {
  module: ModuleSummaryPayload;
  learning: LearningProgressPayload;
  accessible: boolean;
}

export interface TheoryEntryPayload {
  submoduleCode: string;
  submoduleLabel: string;
  title: string;
  readingMinutes: number | null;
}

export interface TheoryCatalogModulePayload {
  id: string;
  code: string;
  icon: string | null;
  color: string | null;
  isPremium: boolean;
  label: string;
  description: string;
  entries: TheoryEntryPayload[];
}

export interface TheoryCatalogPayload {
  modules: TheoryCatalogModulePayload[];
  access: MobileModuleAccess;
}

export interface TheoryPayload {
  moduleCode: string;
  submoduleCode: string;
  submoduleLabel: string;
  title: Localized;
  body: Localized;
  readingMinutes: number | null;
  languageSettings: QuestionLanguageSettings;
}

export interface QuestionLanguageSettings {
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
}

export interface PracticePayload {
  module: { code: string; label: string };
  submodule: { code: string; label: string } | null;
  questions: ExamQuestion[];
  languageSettings: QuestionLanguageSettings;
}

export interface ReviewPayload {
  questions: ExamQuestion[];
  languageSettings: QuestionLanguageSettings;
}

export interface ExamTypePayload {
  id: string;
  code: string;
  label: string;
  minLevel: string;
}

export interface ExamConfigPayload {
  questionCount: number;
  durationSec: number;
  passRatio: number;
  passMark: number;
}

export interface MockTestSummaryPayload {
  id: string;
  number: number;
  questionCount: number;
  lastAttempt: {
    attemptId: string;
    score: number | null;
    total: number;
    passed: boolean | null;
  } | null;
}

export interface ExamCatalogGroupPayload {
  examType: ExamTypePayload;
  config: ExamConfigPayload;
  mockTests: MockTestSummaryPayload[];
}

export interface ExamCatalogPayload {
  premium: boolean;
  groups: ExamCatalogGroupPayload[];
}

export interface ExamPrepPayload {
  mockTest: {
    id: string;
    number: number;
    examTypeCode: string;
    examTypeLabel: string;
    config: ExamConfigPayload;
  };
  questions: ExamQuestion[];
  resume: { attemptId: string; startedAt: IsoDate; session: ExamSession } | null;
}

export interface AttemptModuleBreakdownPayload {
  label: string;
  correct: number;
  total: number;
  earned: number;
  points: number;
}

export interface AttemptReviewAnswerPayload {
  questionId: string;
  position: number;
  isCorrect: boolean;
  points: number;
  weight: number;
  chosenOptionIds: string[];
  question: {
    id: string;
    kind: QuestionKind;
    type: QuestionType;
    text: Localized;
    explanation: Localized;
    options: ExamOption[];
    media: MediaAsset[];
  };
}

export interface AttemptResultPayload {
  attemptId: string;
  mode: string;
  mockTestNumber: number | null;
  examTypeLabel: string;
  score: number;
  total: number;
  passed: boolean;
  passRatio: number;
  correct: number;
  byModule: AttemptModuleBreakdownPayload[];
  answers: AttemptReviewAnswerPayload[];
  contentSettings: QuestionLanguageSettings;
}

export interface LinkedAccountPayload {
  providerId: string;
  createdAt: IsoDate;
}

export interface ProfilePayload {
  user: MobileUser;
  memberSince: IsoDate;
  lastLoginAt: IsoDate | null;
  loginCount: number;
  accounts: LinkedAccountPayload[];
  premium: MobilePremiumStatus;
  emailVerificationEnabled: boolean;
}

export interface AccessRequestPayload {
  id: string;
  status: string;
  message: string;
  adminNote: string | null;
  createdAt: IsoDate;
}

export interface PremiumPayload {
  status: MobilePremiumStatus;
  stripeReady: boolean;
  priceLabel: string;
  latestRequest: AccessRequestPayload | null;
}

export interface InvoicePayload {
  id: string;
  status: string;
  plan: string;
  amountCents: number;
  currency: string;
  createdAt: IsoDate;
  customerEmail: string | null;
  invoiceNumber: string | null;
  hostedUrl: string | null;
  pdfUrl: string | null;
}

export interface InvoiceListPayload {
  items: InvoicePayload[];
  page: number;
  totalPages: number;
  total: number;
}

export interface BillingSyncPayload {
  confirmed: boolean;
  premium: MobilePremiumStatus;
}
