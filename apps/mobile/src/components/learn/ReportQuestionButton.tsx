import { Flag, X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, View } from "react-native";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { ApiError, apiFetch } from "@/lib/api";
import {
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  REPORT_REASON_KEYS,
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/report-shared";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function ReportQuestionButton({ questionId }: { questionId: string }) {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("WRONG_ANSWER");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<"success" | "duplicate" | null>(null);

  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  function close() {
    if (busy) return;
    setOpen(false);
    setReason("WRONG_ANSWER");
    setMessage("");
    setError(null);
    setOutcome(null);
  }

  async function submit() {
    if (busy) return;
    const trimmed = message.trim();
    if (trimmed.length < REPORT_MESSAGE_MIN || trimmed.length > REPORT_MESSAGE_MAX) {
      setError(t("report.errorInvalid"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiFetch("/api/reports", {
        method: "POST",
        body: { questionId, reason, message: trimmed },
      });
      setOutcome("success");
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "";
      if (code === "report_duplicate") setOutcome("duplicate");
      else if (code === "rate_limited") setError(t("report.errorRateLimited"));
      else if (code === "question_not_found") setError(t("report.errorNotFound"));
      else if (
        code === "invalid_message" ||
        code === "invalid_reason" ||
        code === "invalid_question"
      ) {
        setError(t("report.errorInvalid"));
      } else {
        setError(t("report.errorGeneric"));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        hitSlop={8}
        style={{ flexDirection: rowDir, alignItems: "center", gap: 5 }}
      >
        <Flag size={13} color={colors.muted} />
        <Text variant="caption" tone="muted" weight="semibold">
          {t("report.button")}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(15, 10, 7, 0.5)",
            justifyContent: "center",
            padding: 18,
          }}
        >
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.line,
              borderWidth: 1,
              borderRadius: radius.card,
              padding: 18,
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
              <Text variant="h3" style={{ flex: 1 }}>
                {t("report.title")}
              </Text>
              <IconButton
                accessibilityLabel={t("common.close")}
                onPress={close}
                icon={<X size={18} color={colors.muted} />}
              />
            </View>

            {outcome ? (
              <View style={{ gap: 12 }}>
                <AuthNotice tone="success">
                  {outcome === "success" ? t("report.success") : t("report.duplicate")}
                </AuthNotice>
                <Button title={t("common.close")} fullWidth onPress={close} />
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <Text variant="caption" tone="muted" weight="semibold">
                  {t("report.reasonLabel")}
                </Text>
                <View style={{ flexDirection: rowDir, flexWrap: "wrap", gap: 8 }}>
                  {REPORT_REASONS.map((value) => (
                    <Chip
                      key={value}
                      label={t(REPORT_REASON_KEYS[value])}
                      selected={reason === value}
                      onPress={() => setReason(value)}
                    />
                  ))}
                </View>

                <Text variant="caption" tone="muted" weight="semibold">
                  {t("report.messageLabel")}
                </Text>
                <Input
                  multiline
                  value={message}
                  onChangeText={setMessage}
                  placeholder={t("report.messagePlaceholder")}
                  maxLength={REPORT_MESSAGE_MAX}
                  numberOfLines={4}
                  textAlignVertical="top"
                  style={{ minHeight: 100 }}
                />

                {error ? (
                  <Text variant="caption" tone="bad700" weight="semibold">
                    {error}
                  </Text>
                ) : null}

                <View style={{ flexDirection: rowDir, justifyContent: "flex-end", gap: 8 }}>
                  <Button
                    title={t("common.cancel")}
                    variant="outline"
                    onPress={close}
                    disabled={busy}
                  />
                  <Button
                    title={busy ? t("report.sending") : t("report.submit")}
                    onPress={() => void submit()}
                    loading={busy}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}
