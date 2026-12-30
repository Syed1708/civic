import type { TranslationKey } from "@civic/i18n";

const API_ERROR_KEYS: Record<string, TranslationKey> = {
  unauthorized: "api.unauthorized",
  forbidden: "api.forbidden",
  "invalid body": "api.invalidBody",
  "invalid payload": "api.invalidPayload",
  "invalid lang": "api.invalidLang",
  "missing mock test": "api.missingMockTest",
  "invalid mock test": "api.invalidMockTest",
  "no questions": "api.noQuestions",
  "questionId required": "api.questionIdRequired",
  "question not found": "api.questionNotFound",
  premium_required: "api.premiumRequired",
  request_pending: "api.requestPending",
  stripe_unavailable: "api.stripeUnavailable",
  "terms required": "api.termsRequired",
  "withdrawal waiver required": "api.withdrawalWaiverRequired",
  invoice_unavailable: "api.invoiceUnavailable",
  invoice_not_found: "api.invoiceUnavailable",
  not_found: "notFound.title",
  error: "api.generalError",
};

export function localizeApiError(
  message: string | null | undefined,
  t: (key: TranslationKey) => string,
): string {
  if (!message) return "";
  const key = API_ERROR_KEYS[message];
  return key ? t(key) : message;
}
