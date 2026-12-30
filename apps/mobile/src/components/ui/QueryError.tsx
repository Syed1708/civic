import { AlertCircle } from "lucide-react-native";

import { ApiError } from "@/lib/api";
import { localizeApiError } from "@/lib/api-errors";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

import { Button } from "./Button";
import { EmptyState } from "./EmptyState";

export function QueryError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useLang();
  const { colors } = useTheme();

  let body = t("errorPage.body");
  if (error instanceof ApiError && error.code) {
    const localized = localizeApiError(error.code, t);
    if (localized && localized !== error.code) body = localized;
  }

  return (
    <EmptyState
      icon={<AlertCircle size={26} color={colors.accent} />}
      title={t("errorPage.title")}
      body={body}
    >
      <Button title={t("errorPage.retry")} fullWidth onPress={onRetry} />
    </EmptyState>
  );
}
