import type { ExamPrepPayload, ExamSession } from "@civic/core";
import {
  advance,
  answerCurrent,
  canSkip,
  createSession,
  currentQuestionId,
  formatClock,
  remainingMs,
  sessionAnswerMap,
  sessionProgress,
  skipCurrent,
} from "@civic/core";
import type { TranslationKey } from "@civic/i18n";
import { useQueryClient } from "@tanstack/react-query";
import { usePreventRemove, useRouter } from "expo-router";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FastForward,
  Flag,
  GraduationCap,
  Info,
  ListChecks,
  LogOut,
  Play,
  X,
} from "lucide-react-native";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AppState,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { Bilingual } from "@/components/learn/Bilingual";
import { QuestionMedia } from "@/components/learn/QuestionMedia";
import { ReportQuestionButton } from "@/components/learn/ReportQuestionButton";
import { SpeakButton } from "@/components/learn/SpeakButton";
import { BrandLoader } from "@/components/ui/BrandLoader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import { Progress } from "@/components/ui/Progress";
import { Text } from "@/components/ui/Text";
import { ApiError, apiFetch } from "@/lib/api";
import { localizeApiError } from "@/lib/api-errors";
import { queryKeys } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

function errorMessage(error: unknown, t: Translate): string {
  if (error instanceof ApiError) {
    const localized = localizeApiError(error.code, t);
    if (localized && localized !== error.code) return localized;
  }
  return t("common.error");
}

function IntroStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        borderRadius: radius.xl,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
        padding: 10,
        gap: 6,
      }}
    >
      <View
        style={{
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignItems: "center",
          gap: 4,
        }}
      >
        {icon}
        <Text variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </Text>
      </View>
      <Text
        variant="number"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ fontSize: 20, lineHeight: 24 }}
      >
        {value}
      </Text>
    </View>
  );
}

function RuleRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <View
      style={{
        flexDirection: dir === "rtl" ? "row-reverse" : "row",
        alignItems: "flex-start",
        gap: 10,
      }}
    >
      <View
        style={{
          marginTop: 1,
          width: 24,
          height: 24,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <Text variant="bodySm" tone="inkSoft" style={{ flex: 1 }}>
        {children}
      </Text>
    </View>
  );
}

function NavigatorModal({
  visible,
  onClose,
  session,
  activeId,
}: {
  visible: boolean;
  onClose: () => void;
  session: ExamSession;
  activeId: string | null;
}) {
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const legend = [
    { key: "answered", label: t("exam.answeredLabel"), bg: colors.primary, border: colors.primary },
    { key: "skipped", label: t("exam.skippedLabel"), bg: colors.warn100, border: colors.warn600 },
    { key: "remaining", label: t("exam.remaining"), bg: colors.surfaceMuted, border: colors.line },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15, 10, 7, 0.45)" }}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel={t("common.close")}
        />
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.card,
            borderTopRightRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.line,
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: insets.bottom + 18,
            gap: 14,
          }}
        >
          <View
            style={{
              flexDirection: rowDir,
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <Text variant="h3">{t("exam.navigator")}</Text>
            <IconButton
              accessibilityLabel={t("common.close")}
              onPress={onClose}
              icon={<X size={18} color={colors.muted} />}
              style={{ width: 36, height: 36 }}
            />
          </View>

          <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 8 }}>
            {session.order.map((qid, index) => {
              const answered = Boolean(session.answers[qid]);
              const skipped = !answered && (session.skipCounts[qid] ?? 0) > 0;
              const current = qid === activeId;
              return (
                <View
                  key={qid}
                  accessible
                  accessibilityLabel={t("exam.questionOf", {
                    current: index + 1,
                    total: session.order.length,
                  })}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: radius.md,
                    borderWidth: current ? 2 : 1,
                    borderColor: current
                      ? colors.accent
                      : answered
                        ? colors.primary
                        : skipped
                          ? colors.warn600
                          : colors.line,
                    backgroundColor: answered
                      ? colors.primary
                      : skipped
                        ? colors.warn100
                        : colors.surfaceMuted,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    variant="caption"
                    weight="bold"
                    style={{
                      lineHeight: 15,
                      color: answered
                        ? "#FFFFFF"
                        : skipped
                          ? colors.warn900
                          : current
                            ? colors.accent
                            : colors.muted,
                    }}
                  >
                    {index + 1}
                  </Text>
                </View>
              );
            })}
          </View>

          <View
            style={{
              flexDirection: rowDir,
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
              borderTopWidth: 1,
              borderTopColor: colors.line,
              paddingTop: 12,
            }}
          >
            {legend.map((item) => (
              <View
                key={item.key}
                style={{ flexDirection: rowDir, alignItems: "center", gap: 6 }}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    backgroundColor: item.bg,
                    borderWidth: 1,
                    borderColor: item.border,
                  }}
                />
                <Text variant="caption" tone="muted">
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ConfirmDialog({
  visible,
  onRequestClose,
  title,
  body,
  icon,
  iconBackground,
  iconBorder,
  cancelLabel,
  confirmLabel,
  confirmVariant = "primary",
  summary,
  onConfirm,
}: {
  visible: boolean;
  onRequestClose: () => void;
  title: string;
  body: string;
  icon: ReactNode;
  iconBackground: string;
  iconBorder: string;
  cancelLabel: string;
  confirmLabel: string;
  confirmVariant?: "primary" | "danger" | "outline";
  summary?: ReactNode;
  onConfirm: () => void;
}) {
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onRequestClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(15, 10, 7, 0.5)",
          alignItems: "center",
          justifyContent: "center",
          padding: 18,
        }}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onRequestClose}
          accessibilityLabel={t("common.close")}
        />
        <View
          style={{
            width: "100%",
            maxWidth: 440,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.line,
            borderRadius: radius.card,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              flexDirection: rowDir,
              alignItems: "flex-start",
              gap: 12,
              paddingHorizontal: 18,
              paddingTop: 18,
              paddingBottom: 14,
            }}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: radius.xl,
                borderWidth: 1,
                borderColor: iconBorder,
                backgroundColor: iconBackground,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {icon}
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text variant="h2" style={{ fontSize: 20, lineHeight: 25 }}>
                {title}
              </Text>
              <Text variant="bodySm" tone="muted">
                {body}
              </Text>
            </View>
          </View>

          {summary ? (
            <View
              style={{
                flexDirection: rowDir,
                borderTopWidth: 1,
                borderBottomWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surfaceMuted,
              }}
            >
              {summary}
            </View>
          ) : null}

          <View
            style={{
              flexDirection: rowDir,
              justifyContent: "flex-end",
              gap: 8,
              padding: 14,
            }}
          >
            <Button title={cancelLabel} variant="outline" onPress={onRequestClose} />
            <Button title={confirmLabel} variant={confirmVariant} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function ExamRunner({
  prep,
  mockTestId,
  onBack,
}: {
  prep: ExamPrepPayload;
  mockTestId: string;
  onBack: () => void;
}) {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const { mockTest, questions, resume } = prep;
  const durationSec = mockTest.config.durationSec;
  const passMark = mockTest.config.passMark;
  const passRatio = mockTest.config.passRatio;
  const examLabel = t("exam.mockNumber", { number: mockTest.number });
  const durationMin = Math.round(durationSec / 60);

  const [session, setSession] = useState<ExamSession | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [pending, setPending] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [allowLeave, setAllowLeave] = useState(false);

  const attemptIdRef = useRef<string | null>(null);
  const sessionRef = useRef<ExamSession | null>(null);
  const submittedRef = useRef(false);
  const submittingRef = useRef(false);
  const repeatRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const activeId = session ? currentQuestionId(session) : null;
  const question = activeId ? byId.get(activeId) : undefined;
  const isMulti = question?.type === "MULTIPLE_CHOICE";
  const progressInfo = session
    ? sessionProgress(session)
    : { answered: 0, total: questions.length, position: 1 };
  const left = session ? remainingMs(session, now) : durationSec * 1000;
  const finished = session ? session.finishedAt !== null : false;
  const live = Boolean(session && !finished && !submitting && !allowLeave);
  const resumeInfo = resume ? sessionProgress(resume.session) : null;

  const disablePrevention = usePreventRemove(live, ({ repeat }) => {
    repeatRef.current = repeat;
    setLeaveOpen(true);
  });

  const flushSession = useCallback(() => {
    const id = attemptIdRef.current;
    const current = sessionRef.current;
    if (!id || !current || current.finishedAt !== null || submittingRef.current) return;
    void apiFetch(`/api/exam/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { session: current },
    }).catch(() => undefined);
  }, []);

  const submitSession = useCallback(
    async (answers: Record<string, string[]>) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      setConfirmFinish(false);
      setShowNavigator(false);

      try {
        const data = await apiFetch<{ attemptId?: string }>("/api/exam/submit", {
          method: "POST",
          body: {
            mockTestId,
            attemptId: attemptIdRef.current ?? undefined,
            answers,
          },
        });
        const resultId =
          typeof data.attemptId === "string" && data.attemptId
            ? data.attemptId
            : attemptIdRef.current;

        void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
        void queryClient.invalidateQueries({ queryKey: queryKeys.progress });
        void queryClient.invalidateQueries({ queryKey: queryKeys.examCatalog });
        void queryClient.invalidateQueries({ queryKey: queryKeys.examPrepPrefix });

        setAllowLeave(true);
        disablePrevention();
        if (resultId) {
          router.replace({
            pathname: "/exam/result/[attemptId]",
            params: { attemptId: resultId },
          });
        } else {
          router.replace("/exam");
        }
      } catch (error) {
        if (error instanceof ApiError && error.code === "already_submitted") {
          const resultId = attemptIdRef.current;
          void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard });
          void queryClient.invalidateQueries({ queryKey: queryKeys.progress });
          void queryClient.invalidateQueries({ queryKey: queryKeys.examCatalog });
          void queryClient.invalidateQueries({ queryKey: queryKeys.examPrepPrefix });
          setAllowLeave(true);
          disablePrevention();
          if (resultId) {
            router.replace({
              pathname: "/exam/result/[attemptId]",
              params: { attemptId: resultId },
            });
          } else {
            router.replace("/exam");
          }
          return;
        }
        submittedRef.current = false;
        submittingRef.current = false;
        setSubmitting(false);
        setSubmitError(errorMessage(error, t));
      }
    },
    [disablePrevention, mockTestId, queryClient, router, t],
  );

  const hasSession = session !== null;
  useEffect(() => {
    if (!hasSession) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const appStateSub = AppState.addEventListener("change", (state) => {
      setNow(Date.now());
      if (state !== "active") flushSession();
    });
    return () => {
      clearInterval(timer);
      appStateSub.remove();
    };
  }, [flushSession, hasSession]);

  useEffect(() => {
    const id = attemptIdRef.current;
    if (!session || !id || session.finishedAt !== null || submittingRef.current || submitting) {
      return;
    }
    const timer = setTimeout(() => {
      void apiFetch(`/api/exam/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: { session },
      }).catch(() => undefined);
    }, 500);
    return () => clearTimeout(timer);
  }, [session, submitting]);

  useEffect(() => {
    if (!session || finished || left > 0 || submittedRef.current) return;
    void submitSession(sessionAnswerMap(session));
  }, [finished, left, session, submitSession]);

  useEffect(() => {
    if (!live) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (submittingRef.current) return true;
      repeatRef.current = () => {
        disablePrevention();
        onBack();
      };
      setLeaveOpen(true);
      return true;
    });
    return () => sub.remove();
  }, [disablePrevention, live, onBack]);

  async function start() {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const optionOrders = Object.fromEntries(
        questions.map((q) => [q.id, q.options.map((option) => option.id)]),
      );
      const data = await apiFetch<{ attemptId: string; startedAt: string }>("/api/exam/start", {
        method: "POST",
        body: { mockTestId, optionOrders },
      });
      if (typeof data.attemptId !== "string" || !data.attemptId) {
        throw new ApiError(500, "start_failed");
      }
      const parsed = typeof data.startedAt === "string" ? Date.parse(data.startedAt) : NaN;
      const startedAt = Number.isFinite(parsed) ? parsed : Date.now();
      attemptIdRef.current = data.attemptId;
      submittedRef.current = false;
      submittingRef.current = false;
      setPending([]);
      setSubmitError(null);
      setNow(Date.now());
      setSession(
        createSession(
          questions.map((q) => q.id),
          { durationSec, now: startedAt },
        ),
      );
    } catch (error) {
      setStartError(errorMessage(error, t));
    } finally {
      setStarting(false);
    }
  }

  function resumeExam() {
    if (!resume) return;
    attemptIdRef.current = resume.attemptId;
    submittedRef.current = false;
    submittingRef.current = false;
    setPending([]);
    setSubmitError(null);
    setNow(Date.now());
    setSession(resume.session);
  }

  function choose(optionIds: string[]) {
    if (!session || session.finishedAt !== null || submittingRef.current) return;
    const next = advance(answerCurrent(session, optionIds), Date.now());
    setPending([]);
    setSession(next);
    if (next.finishedAt !== null) {
      void submitSession(sessionAnswerMap(next));
    }
  }

  function toggleOption(optionId: string) {
    if (!session || session.finishedAt !== null || submittingRef.current) return;
    if (!isMulti) {
      choose([optionId]);
      return;
    }
    setPending((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId],
    );
  }

  function skip() {
    if (!session || !canSkip(session) || submittingRef.current) return;
    const next = advance(skipCurrent(session), Date.now());
    setPending([]);
    setSession(next);
  }

  function finishEarly() {
    if (!session) return;
    setConfirmFinish(false);
    void submitSession(sessionAnswerMap(session));
  }

  function requestBack() {
    if (!live) {
      onBack();
      return;
    }
    repeatRef.current = () => {
      disablePrevention();
      onBack();
    };
    setLeaveOpen(true);
  }

  function cancelLeave() {
    repeatRef.current = null;
    setLeaveOpen(false);
  }

  function confirmLeave() {
    setLeaveOpen(false);
    flushSession();
    const repeat = repeatRef.current;
    repeatRef.current = null;
    setAllowLeave(true);
    if (repeat) {
      repeat();
    } else {
      disablePrevention();
      onBack();
    }
  }

  if (submitting) {
    return <BrandLoader label={t("exam.grading")} />;
  }

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={examLabel} subtitle={t("exam.title")} onBack={onBack} />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: insets.bottom + 32,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Card padded={false} style={{ overflow: "hidden" }}>
            <View
              style={{
                backgroundColor: colors.brand50,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
                padding: 18,
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: rowDir,
                  alignItems: "flex-start",
                  gap: 12,
                }}
              >
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: radius.xl,
                    backgroundColor: colors.primary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ClipboardCheck size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text variant="eyebrow" tone="accent">
                    {t("exam.title")}
                  </Text>
                  <Text variant="h1" style={{ fontSize: 28, lineHeight: 34 }}>
                    {examLabel}
                  </Text>
                </View>
              </View>
              <Text variant="bodySm" tone="inkSoft">
                {t("exam.introBody")}
              </Text>
            </View>

            <View style={{ padding: 16, gap: 14 }}>
              <View style={{ flexDirection: rowDir, gap: 8 }}>
                <IntroStat
                  icon={<ListChecks size={14} color={colors.accent} />}
                  label={t("common.questions")}
                  value={`${questions.length}`}
                />
                <IntroStat
                  icon={<Clock size={14} color={colors.accent} />}
                  label={t("exam.duration")}
                  value={`${durationMin} ${t("common.min")}`}
                />
                <IntroStat
                  icon={<GraduationCap size={14} color={colors.accent} />}
                  label={t("exam.introPass")}
                  value={`${passMark}/${questions.length}`}
                />
              </View>

              <View
                style={{
                  borderRadius: radius.xl,
                  borderWidth: 1,
                  borderColor: colors.line,
                  backgroundColor: colors.surfaceMuted,
                  padding: 14,
                  gap: 10,
                }}
              >
                <Text variant="eyebrow" tone="muted">
                  {t("exam.rules")}
                </Text>
                <RuleRow icon={<Info size={13} color={colors.accent} />}>
                  {t("exam.introRuleFrench")}
                </RuleRow>
                <RuleRow icon={<FastForward size={13} color={colors.accent} />}>
                  {t("exam.introRuleSkip")}
                </RuleRow>
                <RuleRow icon={<Clock size={13} color={colors.accent} />}>
                  {t("exam.introRuleTime")}
                </RuleRow>
              </View>

              {resume && resumeInfo ? (
                <View
                  style={{
                    borderRadius: radius.xl,
                    borderWidth: 1,
                    borderColor: colors.brand200,
                    backgroundColor: colors.brand50,
                    padding: 14,
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      flexDirection: rowDir,
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <Text variant="label" tone="accent">
                      {t("exam.resume")}
                    </Text>
                    <Text variant="caption" tone="muted" weight="semibold">
                      {`${resumeInfo.answered}/${resumeInfo.total}`}
                    </Text>
                  </View>
                  <Text variant="bodySm" tone="inkSoft">
                    {t("exam.resumeNote")}
                  </Text>
                </View>
              ) : null}

              {startError ? (
                <View
                  style={{
                    borderRadius: radius.lg,
                    borderWidth: 1,
                    borderColor: colors.bad200,
                    backgroundColor: colors.bad50,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                  }}
                >
                  <Text variant="bodySm" weight="semibold" style={{ color: colors.bad800 }}>
                    {startError}
                  </Text>
                </View>
              ) : null}
            </View>

            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: colors.line,
                padding: 16,
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: rowDir,
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <GraduationCap size={16} color={colors.accent} />
                <Text variant="caption" tone="inkSoft" weight="semibold" style={{ flex: 1 }}>
                  {t("exam.passMark", {
                    pass: passMark,
                    total: questions.length,
                    percent: Math.round((passMark / Math.max(1, questions.length)) * 100),
                  })}
                </Text>
              </View>
              <Button
                title={resume ? t("exam.resume") : starting ? t("exam.starting") : t("exam.start")}
                size="lg"
                fullWidth
                loading={starting}
                icon={<Play size={16} color="#FFFFFF" />}
                onPress={resume ? resumeExam : () => void start()}
              />
            </View>
          </Card>
        </ScrollView>
      </View>
    );
  }

  const leftSec = Math.max(0, Math.ceil(left / 1000));
  const urgent = left < 5 * 60 * 1000;
  const critical = left < 60 * 1000;
  const questionNumber =
    activeId !== null ? Math.max(1, session.order.indexOf(activeId) + 1) : progressInfo.position;
  const timerTone = urgent
    ? critical
      ? colors.bad800
      : colors.bad700
    : colors.ink;
  const timerBackground = urgent
    ? critical
      ? colors.bad100
      : colors.bad50
    : colors.surfaceMuted;
  const timerBorder = urgent ? colors.bad200 : colors.line;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <View
        style={{
          paddingTop: insets.top,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
        }}
      >
        <View
          style={{
            paddingHorizontal: 12,
            paddingTop: 6,
            paddingBottom: 10,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: rowDir,
              alignItems: "center",
              gap: 6,
            }}
          >
            <IconButton
              accessibilityLabel={t("common.back")}
              onPress={requestBack}
              icon={
                <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
                  <ChevronLeft size={20} color={colors.inkSoft} />
                </View>
              }
              style={{ width: 38, height: 38 }}
            />
            <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 4 }}>
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {examLabel}
              </Text>
              <Text variant="label" numberOfLines={1}>
                {t("exam.questionOf", {
                  current: questionNumber,
                  total: progressInfo.total,
                })}
              </Text>
            </View>
            <IconButton
              accessibilityLabel={t("exam.navigator")}
              onPress={() => setShowNavigator(true)}
              icon={<ListChecks size={18} color={colors.inkSoft} />}
              style={{ width: 38, height: 38 }}
            />
            <Button
              title={t("exam.finish")}
              variant="outline"
              size="sm"
              icon={<Flag size={13} color={colors.inkSoft} />}
              onPress={() => setConfirmFinish(true)}
              style={{ height: 38 }}
            />
          </View>

          <View
            style={{
              flexDirection: rowDir,
              alignItems: "center",
              gap: 12,
            }}
          >
            <View
              accessibilityRole="timer"
              accessibilityLabel={`${t("exam.timeLeft")} ${formatClock(leftSec)}`}
              style={{
                flexDirection: rowDir,
                alignItems: "center",
                gap: 8,
                borderRadius: radius.xl,
                borderWidth: 1,
                borderColor: timerBorder,
                backgroundColor: timerBackground,
                paddingHorizontal: 10,
                paddingVertical: 5,
              }}
            >
              <Clock size={16} color={urgent ? colors.bad700 : colors.muted} />
              <View>
                <Text
                  variant="caption"
                  weight="semibold"
                  style={{ color: urgent ? colors.bad700 : colors.muted }}
                >
                  {t("exam.timeLeft")}
                </Text>
                <Text
                  variant="number"
                  style={{
                    fontSize: 21,
                    lineHeight: 23,
                    color: timerTone,
                  }}
                >
                  {formatClock(leftSec)}
                </Text>
              </View>
            </View>

            <View style={{ flex: 1, gap: 5 }}>
              <View
                style={{
                  flexDirection: rowDir,
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text variant="caption" tone="muted">
                  {t("exam.answeredLabel")}
                </Text>
                <Text variant="caption" tone="ink" weight="bold">
                  {`${progressInfo.answered}/${progressInfo.total}`}
                </Text>
              </View>
              <Progress value={progressInfo.answered} max={progressInfo.total} />
            </View>
          </View>
        </View>

        <Progress
          value={left}
          max={Math.max(1, durationSec * 1000)}
          tone={urgent ? "bad" : "brand"}
          style={{ height: 4, borderRadius: 0 }}
        />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: insets.bottom + 32,
          gap: 12,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {submitError ? (
          <Card
            style={{
              borderColor: colors.bad200,
              backgroundColor: colors.bad50,
              gap: 10,
            }}
          >
            <Text variant="bodySm" weight="semibold" style={{ color: colors.bad800 }}>
              {submitError}
            </Text>
            <Button
              title={t("errorPage.retry")}
              size="sm"
              onPress={() => {
                if (session) void submitSession(sessionAnswerMap(session));
              }}
            />
          </Card>
        ) : null}

        {question ? (
          <Card padded={false} style={{ overflow: "hidden" }}>
            <View
              style={{
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
                padding: 16,
              }}
            >
              <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 6 }}>
                <View
                  style={{
                    flexDirection: rowDir,
                    alignItems: "center",
                    gap: 5,
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    borderColor: colors.brand200,
                    backgroundColor: colors.brand50,
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                  }}
                >
                  <ListChecks size={12} color={colors.accent} />
                  <Text variant="caption" tone="accent" weight="semibold">
                    {question.kind === "SITUATION"
                      ? t("question.kindSituation")
                      : t("question.kindKnowledge")}
                  </Text>
                </View>
                {isMulti ? (
                  <View
                    style={{
                      borderRadius: radius.pill,
                      borderWidth: 1,
                      borderColor: colors.line,
                      backgroundColor: colors.surfaceMuted,
                      paddingHorizontal: 9,
                      paddingVertical: 3,
                    }}
                  >
                    <Text variant="caption" tone="inkSoft" weight="semibold">
                      {t("question.multipleChoice")}
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={{ marginTop: 12 }}>
                <Bilingual
                  text={question.text}
                  lang="fr"
                  showFrench
                  showTranslation={false}
                  size="lg"
                />
              </View>
              <QuestionMedia media={question.media} lang="fr" />

              <View
                style={{
                  marginTop: 12,
                  flexDirection: rowDir,
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  borderTopWidth: 1,
                  borderTopColor: colors.line,
                  paddingTop: 10,
                }}
              >
                <SpeakButton text={question.text.fr} lang="fr" />
                <ReportQuestionButton questionId={question.id} />
              </View>
            </View>

            <View style={{ padding: 14, gap: 10 }}>
              {question.options.map((option) => {
                const picked = pending.includes(option.id);
                return (
                  <Pressable
                    key={option.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: picked }}
                    onPress={() => toggleOption(option.id)}
                    style={({ pressed }) => ({
                      flexDirection: rowDir,
                      alignItems: "flex-start",
                      gap: 10,
                      borderRadius: radius.xl,
                      borderWidth: 1,
                      borderColor: picked ? colors.accent : colors.line,
                      backgroundColor: picked ? colors.brand50 : colors.surface,
                      paddingHorizontal: 12,
                      paddingVertical: 11,
                      opacity: pressed ? 0.86 : 1,
                    })}
                  >
                    <View
                      style={{
                        marginTop: 1,
                        width: 28,
                        height: 28,
                        borderRadius: radius.sm,
                        borderWidth: 1,
                        borderColor: picked ? colors.primary : colors.fieldBorder,
                        backgroundColor: picked ? colors.primary : colors.surfaceStrong,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text
                        variant="caption"
                        weight="bold"
                        style={{
                          color: picked ? "#FFFFFF" : colors.inkSoft,
                          lineHeight: 14,
                        }}
                      >
                        {String.fromCharCode(96 + option.ord)}
                      </Text>
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Bilingual
                        text={option.text}
                        lang="fr"
                        showFrench
                        showTranslation={false}
                        size="sm"
                      />
                    </View>

                    {isMulti ? (
                      <View
                        style={{
                          marginTop: 2,
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: picked ? colors.accent : colors.lineStrong,
                          backgroundColor: picked ? colors.accent : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {picked ? <Check size={12} color="#FFFFFF" /> : null}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>

            <View
              style={{
                flexDirection: rowDir,
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                borderTopWidth: 1,
                borderTopColor: colors.line,
                backgroundColor: colors.surfaceMuted,
                paddingHorizontal: 14,
                paddingVertical: 12,
              }}
            >
              <Button
                title={t("exam.skip")}
                variant="outline"
                size="sm"
                disabled={!canSkip(session)}
                icon={<FastForward size={13} color={colors.inkSoft} />}
                onPress={skip}
              />
              {isMulti ? (
                <Button
                  title={t("exam.validate")}
                  size="sm"
                  disabled={pending.length === 0}
                  rightIcon={
                    <View
                      style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}
                    >
                      <ChevronRight size={15} color="#FFFFFF" />
                    </View>
                  }
                  onPress={() => choose(pending)}
                />
              ) : (
                <Text
                  variant="caption"
                  tone="muted"
                  numberOfLines={2}
                  style={{ flex: 1, textAlign: dir === "rtl" ? "left" : "right" }}
                >
                  {t("exam.lockedNote")}
                </Text>
              )}
            </View>
          </Card>
        ) : (
          <Card style={{ alignItems: "center", paddingVertical: 28 }}>
            <Text variant="bodySm" tone="muted">
              {t("exam.empty")}
            </Text>
          </Card>
        )}
      </ScrollView>

      <NavigatorModal
        visible={showNavigator}
        onClose={() => setShowNavigator(false)}
        session={session}
        activeId={activeId}
      />

      <ConfirmDialog
        visible={confirmFinish}
        onRequestClose={() => setConfirmFinish(false)}
        title={t("exam.finishTitle")}
        body={t("exam.unansweredWarning", {
          count: Math.max(0, progressInfo.total - progressInfo.answered),
        })}
        icon={<Flag size={20} color={colors.warn700} />}
        iconBackground={colors.warn50}
        iconBorder={colors.warn200}
        cancelLabel={t("train.continue")}
        confirmLabel={t("exam.finishYes")}
        onConfirm={finishEarly}
        summary={
          <>
            <View
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: 10,
                gap: 2,
              }}
            >
              <Text variant="caption" tone="muted">
                {t("exam.answeredLabel")}
              </Text>
              <Text variant="h3">{`${progressInfo.answered}/${progressInfo.total}`}</Text>
            </View>
            <View style={{ width: 1, backgroundColor: colors.line }} />
            <View
              style={{
                flex: 1,
                alignItems: "center",
                paddingVertical: 10,
                gap: 2,
              }}
            >
              <Text variant="caption" tone="muted">
                {t("exam.timeLeft")}
              </Text>
              <Text variant="h3">{formatClock(leftSec)}</Text>
            </View>
          </>
        }
      />

      <ConfirmDialog
        visible={leaveOpen}
        onRequestClose={cancelLeave}
        title={t("exam.leaveTitle")}
        body={t("exam.leaveBody")}
        icon={<LogOut size={20} color={colors.bad700} />}
        iconBackground={colors.bad50}
        iconBorder={colors.bad200}
        cancelLabel={t("train.continue")}
        confirmLabel={t("exam.leaveYes")}
        confirmVariant="danger"
        onConfirm={confirmLeave}
      />
    </View>
  );
}
