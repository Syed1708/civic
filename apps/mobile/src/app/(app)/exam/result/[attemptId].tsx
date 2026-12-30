import { formatPoints, percent, resolve } from "@civic/core";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, RotateCcw, X } from "lucide-react-native";
import { RefreshControl, View } from "react-native";

import { DetailHeader } from "@/components/layout/DetailHeader";
import { Bilingual } from "@/components/learn/Bilingual";
import { QuestionMedia } from "@/components/learn/QuestionMedia";
import { ReportQuestionButton } from "@/components/learn/ReportQuestionButton";
import { SpeakButton } from "@/components/learn/SpeakButton";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { QueryError } from "@/components/ui/QueryError";
import { Screen } from "@/components/ui/Screen";
import { ScreenSkeleton } from "@/components/ui/ScreenSkeleton";
import { Text } from "@/components/ui/Text";
import { useExamResult } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export default function ExamResultScreen() {
  const params = useLocalSearchParams<{ attemptId?: string }>();
  const attemptId = typeof params.attemptId === "string" ? params.attemptId : "";
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const query = useExamResult(attemptId);
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/exam");
  };

  if (query.isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.results")} subtitle={t("nav.exam")} onBack={goBack} />
        <Screen>
          <ScreenSkeleton rows={4} />
        </Screen>
      </View>
    );
  }

  if (query.isError || !query.data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas }}>
        <DetailHeader title={t("exam.results")} subtitle={t("nav.exam")} onBack={goBack} />
        <Screen>
          <QueryError error={query.error} onRetry={() => void query.refetch()} />
        </Screen>
      </View>
    );
  }

  const result = query.data;
  const settings = result.contentSettings;
  const passed = result.passed;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      <DetailHeader
        title={t("exam.results")}
        subtitle={
          result.mockTestNumber
            ? t("exam.mockNumber", { number: result.mockTestNumber })
            : result.examTypeLabel
        }
        onBack={goBack}
      />
      <Screen
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card
          padded={false}
          style={{
            overflow: "hidden",
            borderColor: passed ? colors.ok500 : colors.bad500,
          }}
        >
          <View
            style={{
              alignItems: "center",
              paddingHorizontal: 20,
              paddingVertical: 24,
              gap: 4,
              backgroundColor: passed ? colors.ok50 : colors.bad50,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: passed ? colors.ok600 : colors.bad600,
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 8,
              }}
            >
              {passed ? (
                <Check size={32} color="#FFFFFF" />
              ) : (
                <X size={32} color="#FFFFFF" />
              )}
            </View>

            {result.mockTestNumber ? (
              <Text variant="label" align="center">
                {t("exam.mockNumber", { number: result.mockTestNumber })}
              </Text>
            ) : null}
            <Text variant="caption" tone="muted" align="center">
              {result.examTypeLabel}
            </Text>
            <Text variant="eyebrow" tone="muted" style={{ marginTop: 8 }}>
              {t("exam.score")}
            </Text>
            <View
              style={{
                flexDirection: "row",
                alignItems: "baseline",
                gap: 3,
                marginTop: 2,
              }}
            >
              <Text variant="display" style={{ fontSize: 48, lineHeight: 54 }}>
                {formatPoints(result.score)}
              </Text>
              <Text variant="h1" tone="muted" style={{ fontSize: 22, lineHeight: 26 }}>
                /{formatPoints(result.total)}
              </Text>
            </View>
            <Text
              variant="label"
              align="center"
              style={{ color: passed ? colors.ok700 : colors.bad700 }}
            >
              {passed ? t("exam.passed") : t("exam.failed")}
            </Text>
            <Text variant="caption" tone="muted" align="center">
              {passed
                ? t("exam.passHintOk")
                : t("exam.passHint", { percent: Math.round(result.passRatio * 100) })}
            </Text>
          </View>

          <View
            style={{
              flexDirection: rowDir,
              gap: 10,
              borderTopWidth: 1,
              borderTopColor: colors.line,
              padding: 14,
            }}
          >
            <Button
              title={t("exam.newExam")}
              icon={<RotateCcw size={15} color="#FFFFFF" />}
              style={{ flex: 1 }}
              fullWidth
              onPress={() => router.replace("/exam")}
            />
            <Button
              title={t("nav.dashboard")}
              variant="outline"
              style={{ flex: 1 }}
              fullWidth
              onPress={() => router.replace("/dashboard")}
            />
          </View>
        </Card>

        <Card padded={false} style={{ overflow: "hidden" }}>
          <Text
            variant="label"
            style={{
              borderBottomWidth: 1,
              borderBottomColor: colors.line,
              paddingHorizontal: 16,
              paddingVertical: 12,
            }}
          >
            {t("exam.breakdown")}
          </Text>
          {result.byModule.map((row, index) => {
            const pct = percent(row.earned, row.points);
            return (
              <View
                key={row.label}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 11,
                  gap: 6,
                  borderTopWidth: index === 0 ? 0 : 1,
                  borderTopColor: colors.line,
                }}
              >
                <View
                  style={{
                    flexDirection: rowDir,
                    alignItems: "baseline",
                    justifyContent: "space-between",
                    gap: 10,
                  }}
                >
                  <Text variant="bodySm" weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
                    {row.label}
                  </Text>
                  <Text variant="caption" tone="muted" weight="bold">
                    {`${formatPoints(row.earned)}/${formatPoints(row.points)}`}
                  </Text>
                </View>
                <Progress
                  value={pct}
                  tone={pct >= 80 ? "ok" : pct >= 50 ? "brand" : "bad"}
                />
              </View>
            );
          })}
        </Card>

        <View style={{ gap: 10 }}>
          <Text variant="h3">{t("exam.review")}</Text>

          {result.answers.map((answer, index) => {
            const question = answer.question;
            const correctOptions = question.options.filter((option) => option.isCorrect);
            const chosenOptions = question.options.filter((option) =>
              answer.chosenOptionIds.includes(option.id),
            );

            return (
              <Card
                key={`${answer.questionId}-${answer.position}`}
                padded={false}
                style={{ overflow: "hidden" }}
              >
                <View
                  style={{
                    flexDirection: rowDir,
                    alignItems: "flex-start",
                    gap: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.line,
                    padding: 14,
                  }}
                >
                  <View
                    style={{
                      marginTop: 2,
                      width: 24,
                      height: 24,
                      borderRadius: radius.sm,
                      backgroundColor: answer.isCorrect ? colors.ok600 : colors.bad600,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {answer.isCorrect ? (
                      <Check size={14} color="#FFFFFF" />
                    ) : (
                      <X size={14} color="#FFFFFF" />
                    )}
                  </View>

                  <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                    <Text variant="caption" tone="muted" weight="semibold">
                      {`${index + 1}`}
                    </Text>
                    <Bilingual
                      text={question.text}
                      lang={settings.questionLanguage}
                      showFrench={settings.showFrench}
                      showTranslation={settings.showTranslation}
                      size="md"
                    />
                    <QuestionMedia media={question.media} lang={settings.questionLanguage} />
                  </View>

                  <SpeakButton
                    text={resolve(question.text, settings.questionLanguage)}
                    lang={settings.questionLanguage}
                  />
                </View>

                <View style={{ padding: 14, gap: 10 }}>
                  <View
                    style={{
                      flexDirection: rowDir,
                      alignItems: "flex-start",
                      gap: 8,
                    }}
                  >
                    <Text
                      variant="caption"
                      weight="bold"
                      style={{ color: colors.ok700, paddingTop: 2 }}
                    >
                      {`${t("exam.correctAnswer")}:`}
                    </Text>
                    <View style={{ flex: 1, gap: 4 }}>
                      {correctOptions.map((option) => (
                        <Bilingual
                          key={option.id}
                          text={option.text}
                          lang={settings.questionLanguage}
                          showFrench={settings.showFrench}
                          showTranslation={settings.showTranslation}
                          size="sm"
                        />
                      ))}
                    </View>
                  </View>

                  {!answer.isCorrect ? (
                    <View
                      style={{
                        flexDirection: rowDir,
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <Text
                        variant="caption"
                        weight="bold"
                        style={{ color: colors.bad700, paddingTop: 2 }}
                      >
                        {`${t("exam.yourAnswer")}:`}
                      </Text>
                      {chosenOptions.length > 0 ? (
                        <View style={{ flex: 1, gap: 4 }}>
                          {chosenOptions.map((option) => (
                            <Bilingual
                              key={option.id}
                              text={option.text}
                              lang={settings.questionLanguage}
                              showFrench={settings.showFrench}
                              showTranslation={settings.showTranslation}
                              size="sm"
                            />
                          ))}
                        </View>
                      ) : (
                        <Text
                          variant="caption"
                          tone="muted"
                          style={{
                            flex: 1,
                            fontStyle: "italic",
                            paddingTop: 2,
                          }}
                        >
                          {t("exam.unanswered")}
                        </Text>
                      )}
                    </View>
                  ) : null}

                  {question.explanation.fr ? (
                    <View
                      style={{
                        borderRadius: radius.lg,
                        borderWidth: 1,
                        borderColor: colors.brand100,
                        backgroundColor: colors.brand50,
                        padding: 12,
                        gap: 6,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: rowDir,
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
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
                      <Bilingual
                        text={question.explanation}
                        lang={settings.questionLanguage}
                        showFrench={settings.showFrench}
                        showTranslation={settings.showTranslation}
                        size="sm"
                      />
                    </View>
                  ) : null}
                </View>

                <View
                  style={{
                    flexDirection: rowDir,
                    justifyContent: "flex-end",
                    borderTopWidth: 1,
                    borderTopColor: colors.line,
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                  }}
                >
                  <ReportQuestionButton questionId={question.id} />
                </View>
              </Card>
            );
          })}
        </View>
      </Screen>
    </View>
  );
}
