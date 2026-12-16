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
