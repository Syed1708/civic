import type { TranslationKey } from "@civic/i18n";

const AUTH_ERROR_KEYS: Record<string, TranslationKey> = {
  "Invalid email or password": "auth.invalidCredentials",
  "Invalid email": "auth.invalidEmail",
  "User already exists.": "auth.emailTaken",
  "User already exists. Use another email.": "auth.emailTaken",
  "Password too short": "auth.passwordTooShort",
  "Password too long": "auth.passwordTooLong",
  "Email not verified": "auth.emailNotVerified",
  "Captcha verification failed": "captcha.failed",
  "Missing CAPTCHA response": "captcha.required",
};

export function authErrorMessage(
  message: string | null | undefined,
  t: (key: TranslationKey) => string,
): string {
  if (!message) return t("common.error");
  const key = AUTH_ERROR_KEYS[message];
  return key ? t(key) : message;
}
