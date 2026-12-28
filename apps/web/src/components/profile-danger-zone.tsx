"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, LogOut, Trash2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

export function ProfileDangerZone({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [signOutConfirm, setSignOutConfirm] = useState(false);
  const [signOutBusy, setSignOutBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOutAll() {
    if (signOutBusy) return;
    setSignOutBusy(true);
    setError(null);
    try {
      const result = await authClient.revokeSessions();
      if (result.error) throw new Error(result.error.message ?? t("common.error"));
      router.push("/login");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
      setSignOutBusy(false);
    }
  }

  async function deleteAccount(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (confirmEmail.trim().toLowerCase() !== email.toLowerCase()) {
      setError(t("profile.deleteAccountMismatch"));
      return;
    }
    if (hasPassword && !password) {
      setError(t("profile.deleteAccountPasswordRequired"));
      return;
    }
    setDeleteBusy(true);
    try {
      const result = await authClient.deleteUser(hasPassword ? { password } : {});
      if (result.error) {
        const message = result.error.message ?? "";
        const code = (result.error as { code?: string }).code;
        if (code === "SESSION_EXPIRED" || message.startsWith("Session expired")) {
          throw new Error(t("profile.deleteAccountFreshSession"));
        }
        if (message === "Invalid password") throw new Error(t("profile.wrongPassword"));
        throw new Error(message || t("common.error"));
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
      setDeleteBusy(false);
    }
  }

  return (
    <section className="card overflow-hidden border-bad-500/30">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-bad-50 text-bad-700">
          <AlertTriangle className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink">{t("profile.dangerZone")}</h2>
        </div>
      </div>

      <div className="divide-y divide-line">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">{t("profile.signOutAll")}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {t("profile.signOutAllHint")}
            </p>
          </div>
          {signOutConfirm ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-bad-700">
                {t("profile.signOutAllConfirm")}
              </span>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={signOutAll}
                disabled={signOutBusy}
              >
                {signOutBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-3.5" />
                )}
                {t("profile.signOutAllConfirmCta")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSignOutConfirm(false)}
                disabled={signOutBusy}
              >
                {t("common.cancel")}
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSignOutConfirm(true)}
            >
              <LogOut className="size-3.5" />
              {t("profile.signOutAll")}
            </Button>
          )}
        </div>

        <div className="px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">{t("profile.deleteAccount")}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {t("profile.deleteAccountHint")}
              </p>
              {!hasPassword ? (
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  {t("profile.deleteAccountGoogleHint")}
                </p>
              ) : null}
            </div>
            {!deleteOpen ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => {
                  setDeleteOpen(true);
                  setError(null);
                }}
              >
                <Trash2 className="size-3.5" />
                {t("profile.deleteAccount")}
              </Button>
            ) : null}
          </div>

          {deleteOpen ? (
            <form onSubmit={deleteAccount} className="mt-4 grid gap-3">
              <div>
                <Label htmlFor="delete-confirm-email">{t("profile.deleteAccountConfirm")}</Label>
                <Input
                  id="delete-confirm-email"
                  type="email"
                  autoComplete="off"
                  required
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                />
              </div>
              {hasPassword ? (
                <div>
                  <Label htmlFor="delete-confirm-password">{t("profile.currentPassword")}</Label>
                  <Input
                    id="delete-confirm-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              ) : null}
              <FieldError>{error}</FieldError>
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeleteOpen(false);
                    setConfirmEmail("");
                    setPassword("");
                    setError(null);
                  }}
                  disabled={deleteBusy}
                >
                  {t("common.cancel")}
                </Button>
                <Button type="submit" variant="danger" size="sm" disabled={deleteBusy}>
                  {deleteBusy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-3.5" />
                  )}
                  {t("profile.deleteAccountCta")}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      </div>

      {!deleteOpen && error ? (
        <p className="px-5 pb-4 text-xs font-semibold text-bad-700">{error}</p>
      ) : null}
    </section>
  );
}
