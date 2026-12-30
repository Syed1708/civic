import type { ExamQuestion, QuestionLanguageSettings } from "@civic/core";
import { gradeAnswer, percent, resolve } from "@civic/core";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, RotateCcw, X } from "lucide-react-native";
import { useRef, useState } from "react";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { Text } from "@/components/ui/Text";
import { apiFetch } from "@/lib/api";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Bilingual } from "./Bilingual";
import { QuestionMedia } from "./QuestionMedia";
import { ReportQuestionButton } from "./ReportQuestionButton";
import { SpeakButton } from "./SpeakButton";

export function PracticeRunner({
  questions,
  settings,
  onFinish,
  finishLabel,
}: {
  questions: ExamQuestion[];
  settings: QuestionLanguageSettings;
  onFinish: () => void;
  finishLabel?: string;
}) {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const questionStartRef = useRef(Date.now());

  const rowDir = dir === "rtl" ? "row-reverse" : "row";
  const question = questions[index];
  const chosen = question ? (selected[question.id] ?? []) : [];
  const isRevealed = question ? Boolean(revealed[question.id]) : false;
  const isMulti = question?.type === "MULTIPLE_CHOICE";
  const answeredCount = Object.keys(revealed).length;
  const correctCount = questions.filter((q) =>
    gradeAnswer(q, selected[q.id] ?? []),
  ).length;

  function invalidateProgress() {
    void queryClient.invalidateQueries({ queryKey: ["mobile", "dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["mobile", "progress"] });
    void queryClient.invalidateQueries({ queryKey: ["mobile", "modules"] });
  }

  function reset() {
    setIndex(0);
    setSelected({});
    setRevealed({});
    setDone(false);
    setBusy(false);
    questionStartRef.current = Date.now();
  }

  async function reveal(optionIds: string[]) {
    if (!question || busy || revealed[question.id]) return;
    setBusy(true);
    setSelected((prev) => ({ ...prev, [question.id]: optionIds }));
    setRevealed((prev) => ({ ...prev, [question.id]: true }));

    try {
      const elapsedMs = Math.max(0, Math.min(120_000, Date.now() - questionStartRef.current));
      await apiFetch("/api/practice/answer", {
        method: "POST",
        body: { questionId: question.id, optionIds, elapsedMs },
      });
      invalidateProgress();
    } catch {
      // Practice still works offline; progress sync is best-effort.
    }
    setBusy(false);
  }

  function toggleOption(optionId: string) {
    if (!question || isRevealed || busy) return;
    if (!isMulti) {
      void reveal([optionId]);
      return;
    }
    setSelected((prev) => {
      const current = prev[question.id] ?? [];
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((value) => value + 1);
    questionStartRef.current = Date.now();
  }

  if (done) {
    const pct = percent(correctCount, questions.length);
    return (
      <Card style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 20, gap: 6 }}>
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: pct >= 80 ? colors.ok50 : colors.brand50,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {pct >= 80 ? (
            <Check size={32} color={colors.ok700} />
          ) : (
            <RotateCcw size={28} color={colors.accent} />
          )}
        </View>
        <Text variant="h2" style={{ marginTop: 10 }}>
          {correctCount} / {questions.length}
        </Text>
        <Text variant="bodySm" tone="muted">
          {pct}%
        </Text>
        <View style={{ alignSelf: "stretch", gap: 10, marginTop: 18 }}>
          <Button
            title={t("train.restart")}
            variant="outline"
            fullWidth
            icon={<RotateCcw size={16} color={colors.inkSoft} />}
            onPress={reset}
          />
          <Button title={finishLabel ?? t("exam.finish")} fullWidth onPress={onFinish} />
        </View>
      </Card>
    );
  }

  if (!question) {
    return (
      <Card style={{ alignItems: "center", paddingVertical: 28 }}>
        <Text variant="bodySm" tone="muted">
          —
        </Text>
      </Card>
    );
  }

  return (
    <View style={{ width: "100%" }}>
      <View
        style={{
          flexDirection: rowDir,
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <Progress value={answeredCount} max={questions.length} style={{ flex: 1 }} />
        <Text variant="caption" tone="muted" weight="bold">
          {index + 1} / {questions.length}
        </Text>
      </View>

      <Card padded={false} style={{ overflow: "hidden" }}>
        <View style={{ borderBottomWidth: 1, borderBottomColor: colors.line, padding: 16 }}>
          <Bilingual
            text={question.text}
            lang={settings.questionLanguage}
            showFrench={settings.showFrench}
            showTranslation={settings.showTranslation}
            size="lg"
          />
          <QuestionMedia media={question.media} lang={settings.questionLanguage} />
          <View
            style={{
              marginTop: 12,
              flexDirection: rowDir,
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <SpeakButton
              text={resolve(question.text, settings.questionLanguage)}
              lang={settings.questionLanguage}
            />
            <ReportQuestionButton questionId={question.id} />
          </View>
        </View>

        <View style={{ padding: 14, gap: 10 }}>
          {question.options.map((option) => {
            const isChosen = chosen.includes(option.id);
            const showCorrect = isRevealed && option.isCorrect;
            const showWrong = isRevealed && isChosen && !option.isCorrect;
            const optionBorder = showCorrect
              ? colors.ok500
              : showWrong
                ? colors.bad500
                : !isRevealed && isChosen
                  ? colors.accent
                  : colors.line;
            const optionBackground = showCorrect
              ? colors.ok50
              : showWrong
                ? colors.bad50
                : !isRevealed && isChosen
                  ? colors.brand50
                  : colors.surface;
            const badgeBackground = showCorrect
              ? colors.ok600
              : showWrong
                ? colors.bad600
                : isChosen
                  ? colors.primary
                  : "transparent";
            const badgeBorder = showCorrect
              ? colors.ok600
              : showWrong
                ? colors.bad600
                : isChosen
                  ? colors.primary
                  : colors.lineStrong;

            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isChosen, disabled: isRevealed || busy }}
                onPress={() => toggleOption(option.id)}
                disabled={isRevealed || busy}
                style={({ pressed }) => ({
                  flexDirection: rowDir,
                  alignItems: "flex-start",
                  gap: 10,
                  borderRadius: radius.xl,
                  borderWidth: 1,
                  borderColor: optionBorder,
                  backgroundColor: optionBackground,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  opacity: isRevealed && !showCorrect && !showWrong ? 0.6 : pressed ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    marginTop: 1,
                    width: 26,
                    height: 26,
                    borderRadius: radius.sm,
                    borderWidth: 1,
                    borderColor: badgeBorder,
                    backgroundColor: badgeBackground,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {showCorrect ? (
                    <Check size={14} color="#FFFFFF" />
                  ) : showWrong ? (
                    <X size={14} color="#FFFFFF" />
                  ) : (
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{
                        color: isChosen ? "#FFFFFF" : colors.muted,
                        lineHeight: 14,
                      }}
                    >
                      {String.fromCharCode(96 + option.ord)}
                    </Text>
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <Bilingual
                    text={option.text}
                    lang={settings.questionLanguage}
                    showFrench={settings.showFrench}
                    showTranslation={settings.showTranslation}
                    size="sm"
                  />
                </View>
              </Pressable>
            );
          })}
        </View>

        {isMulti && !isRevealed ? (
          <View
            style={{
              flexDirection: rowDir,
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              borderTopWidth: 1,
              borderTopColor: colors.line,
              paddingHorizontal: 14,
              paddingVertical: 12,
            }}
          >
            <Text variant="caption" tone="muted" style={{ flex: 1 }}>
              {t("train.multiHint")}
            </Text>
            <Button
              title={t("exam.validate")}
              size="sm"
              disabled={busy || chosen.length === 0}
              loading={busy}
              onPress={() => void reveal(chosen)}
            />
          </View>
        ) : null}

        {isRevealed ? (
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: colors.line,
              backgroundColor: colors.surfaceMuted,
              padding: 14,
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
              <Text variant="eyebrow" tone="accent">
                {t("exam.explanation")}
              </Text>
              <SpeakButton
                text={resolve(question.explanation, settings.questionLanguage)}
                lang={settings.questionLanguage}
              />
            </View>
            <View style={{ marginTop: 6 }}>
              <Bilingual
                text={question.explanation}
                lang={settings.questionLanguage}
                showFrench={settings.showFrench}
                showTranslation={settings.showTranslation}
                size="sm"
              />
            </View>
            <Button
              title={
                index + 1 >= questions.length
                  ? t("train.finishSession")
                  : t("train.nextQuestion")
              }
              fullWidth
              style={{ marginTop: 14 }}
              rightIcon={
                <View
                  style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}
                >
                  <ChevronRight size={16} color="#FFFFFF" />
                </View>
              }
              onPress={next}
            />
          </View>
        ) : null}
      </Card>
    </View>
  );
}
