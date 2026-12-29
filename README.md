# Civic — multi-language prep for the French civic exam

Study platform for the **examen civique** (40 QCM · 45 min · 32/40 to pass).
Every question, option and explanation is stored in **French + Bengali + English + Arabic** (Pashto ready),
and the learner chooses which pair to see.

## Stack

- **Next.js 16** (App Router, Turbopack) + TypeScript + Tailwind v4
- **MySQL 8 + Prisma** — content, progress, attempts
- **Better Auth** — email/password + Google OAuth
- **npm workspaces**

```
apps/web            Next.js app (public site, learner area, /admin)
packages/core       exam engine, scoring, skip-queue session, SM-2 SRS, language pairing
packages/db         Prisma schema, client, seed, verification scripts
packages/i18n       UI dictionaries (fr, bn, en, ar, ps)
```

## Getting started

All commands run from the repo root. The root `package.json` pins `packageManager`,
which turbo requires — without it `npm run dev` fails with *"Missing packageManager field"*.

```bash
# 1. install
npm install

# 2. database (Laragon MySQL, root without password)
"C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin\mysql.exe" -u root -e \
  "CREATE DATABASE IF NOT EXISTS civic CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 3. schema + client + content
npm run db:push
npm run db:generate
npm run db:seed

# 4. env — create apps/web/.env
DATABASE_URL="mysql://root@localhost:3306/civic"
BETTER_AUTH_SECRET="<32+ random chars>"
BETTER_AUTH_URL="http://localhost:3000"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
GOOGLE_CLIENT_ID=""         # optional; button hides itself when empty
GOOGLE_CLIENT_SECRET=""
RESEND_API_KEY=""           # optional; enables transactional emails
EMAIL_FROM=""               # verified sender, e.g. "Civic <no-reply@your-domain>"
CRON_SECRET=""              # protects /api/cron/reminders

# 5. run
npm run dev                 # http://localhost:3000
```

Google sign-in appears only when both Google env vars are set.

If port 3000 is held by an old server:

```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess -Force
```

## Mobile app (Expo)

The learner app lives in `apps/mobile` (Expo SDK 58 + Expo Router) and shares
`@civic/core`, `@civic/i18n` and the web backend.

```bash
# 1. install (from repo root)
npm install

# 2. point the app at the Next.js server — create apps/mobile/.env
EXPO_PUBLIC_API_URL=http://localhost:3000   # Android emulator: http://10.0.2.2:3000
                                             # physical device: http://<your-lan-ip>:3000

# 3. start the web backend (terminal 1) and Expo (terminal 2)
npm run dev
npm run mobile
```

See `apps/mobile/README.md` for details.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server on :3000 (via turbo) |
| `npm run mobile` | Expo dev server for `apps/mobile` |
| `npm run mobile:android` | Expo on Android (emulator or device) |
| `npm run mobile:ios` | Expo on iOS simulator (macOS only) |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` across all workspaces (incl. mobile) |
| `npm run test` | Core engine tests (vitest) |
| `npm run db:push` | Apply the Prisma schema |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:seed` | Seed modules, submodules, questions |
| `npm run db:seed-mock-tests` | Starter mock-test catalog (3 per empty exam type); `-- --official` applies the 40q/45min format and regenerates mismatched tests |
| `npm run db:studio` | Prisma Studio |
| `npm run db:check` | Exam-distribution check + flow tests |
| `npm run db:cleanup-uploads` | Delete uploaded media not referenced by any question/theory (older than 24h) |

## The exam is the constraint

- Official template: 40 questions, 45 minutes, **32/40** to pass (80%).
- Mock tests are configured per exam type via `ExamConfig`: all three exam types default
  to the official format — **40 questions / 45 minutes / 80% to pass**; duration, question
  count and pass ratio remain editable in `/admin/mock-tests`.
- Each exam type has a numbered mock-test catalog (`Examen blanc #1`, `#2`, …) with
  pre-generated, fixed question sets (`MockTest` + `MockTestQuestion`). The catalog starts empty:
  admins generate 10/20/… tests from `/admin/mock-tests/[examTypeId]`, then can regenerate,
  reorder, deactivate, or delete them. Learners can retake any active test; each attempt records
  the test and a config snapshot.
- After seeding, `npm run db:seed-mock-tests -- --official` sets existing configs to the
  official format, regenerates any mock test whose size no longer matches, and creates 3
  starter tests per empty catalog (`--count=N` changes the number, `--dry-run` previews).
  A non-empty catalog is left untouched unless `--official` finds size mismatches.
- Per-submodule quotas live in `Submodule.examQuota` (seeded from the official 40-question
  template) and are scaled to each config's question count with `scaleTemplate()` (largest
  remainder, deterministic).
- 28 knowledge + 12 situational questions in the official template. Module totals:

| Module | Total |
|---|---|
| Principes et valeurs | 11 |
| Droits et devoirs | 11 |
| Histoire, géographie, culture | 8 |
| Institutions | 6 |
| Vivre en société | 4 |

`buildExam()` honours the scaled quotas and is deterministic per seed, so results are testable.
`createSession()` implements the real rules: skip a question (it returns once at the end),
cannot go back after confirming, confirming empty counts as wrong.

## Multi-language model

Content rows carry flat columns (`textFr`, `textBn`, `textEn`, `textAr`, `textPs`).
`packages/core/src/language.ts` turns them into a `Localized` object and decides what to render:

- `questionLanguage` — which translation to show (independent of the interface language)
- `showFrench` — keep the French line (it is the exam language)
- `showTranslation` — show the chosen language

Arabic and Pashto flip the text to RTL per element.

Interface language is stored in `UserSettings.uiLanguage`, so it follows the learner across
devices; the cookie is only the fallback for anonymous visitors.

## Routes

| Area | Path |
|---|---|
| Landing / auth | `/`, `/login`, `/register`, `/forgot-password`, `/reset-password` |
| Public guide & free test | `/{lang}/examen-civique`, `/{lang}/examen-civique/[csp\|cr\|naturalisation]` (bare `/examen-civique` → `/fr/...`) |
| Public answers | `/{lang}/reponses`, `/{lang}/reponses/[csp\|cr\|naturalisation]` |
| Public info | `/{lang}/ressources`, `/{lang}/a-propos`, `/{lang}/changelog` |
| Public B2B | `/{lang}/organismes` — licence page, free 15-question sample, quote form |
| Learn | `/dashboard`, `/modules`, `/modules/[code]` |
| Practise | `/practice/[code]/[[...submodule]]` — instant feedback |
| Review | `/review` — spaced-repetition queue |
| Exam | `/exam` (numbered mock-test catalog) → `/exam/start/[mockTestId]` → `/exam/[id]` (score, per-module breakdown, full correction) |
| Progress | `/progress` |
| Profile | `/profile` — account info, display name, sign-in methods, password |
| Settings | `/settings` — language pair, daily goal, exam date, reminders |
| Admin | `/admin`, `/admin/mock-tests`, `/admin/mock-tests/[examTypeId]`, `/admin/questions`, `/admin/questions/new`, `/admin/questions/[id]`, `/admin/changelog`, `/admin/reports`, `/admin/leads` |

Admin access requires `role = ADMIN` or `EDITOR` on the user row.

Public reference pages are locale-prefixed (`fr`, `bn`, `en`, `ar`, `ps`) with
canonical + hreflang metadata; `proxy.ts` passes the URL locale to the root layout so
`<html lang/dir>` matches. The free 20-question test (`/{lang}/examen-civique/[exam]`)
selects published knowledge questions from the official `sourceRef` bank
(`examen-civique-2026:NAT|CR|CSP:NNN`), never ships correctness data to the browser, and
scores server-side at `POST /api/public/quiz/score`. `/sitemap.xml` and `/robots.txt` are
generated by `sitemap.ts` / `robots.ts`.

## Auth, password reset & error pages

- **Password reset**: `/login` → « Mot de passe oublié ? » → `/forgot-password`. Better Auth sends
  the reset link through Resend (`emailAndPassword.sendResetPassword` in `lib/auth.ts`), in the
  learner's UI language. The email link validates the one-hour token and redirects to
  `/reset-password?token=…`, where the learner chooses a new password (min 8 characters). Requests
  always return the same generic message, so emails cannot be enumerated. Without
  `RESEND_API_KEY`/`EMAIL_FROM` the form shows an “email not configured” notice and disables submit.
- **Email verification**: sign-up sends a localized verification email when Resend is configured
  (`emailVerification.sendOnSignUp`); the link expires after 1 hour and lands on
  `/login?verified=1` (or `/profile?verified=1` when resent from `/profile`). When email is
  configured, password sign-in requires a verified address
  (`emailAndPassword.requireEmailVerification`): unverified sign-in attempts resend the link
  (`sendOnSignIn`) and show a localized notice, and sign-up no longer auto-signs-in (it returns a
  generic response for existing emails). Unverified learners see a banner in the learner shell and
  a resend card on `/profile` (`POST /api/auth/send-verification-email`). Verified local emails
  also allow implicit Google account linking for the same address. Without Resend configured,
  verification stays soft (no login block) so local/dev accounts keep working.
- **Google sign-in**: the Google button is only rendered when both `GOOGLE_CLIENT_ID` and
  `GOOGLE_CLIENT_SECRET` are set (same flag as Better Auth's provider config). OAuth sign-in builds
  the same `User`/`Session` rows as password sign-in: `databaseHooks.user.create` enforces the
  registration toggle and `ADMIN_EMAILS`, `databaseHooks.session.create` checks the account status,
  records the login event and applies the single-session rule, and the session cookie is read by
  `getSession()` everywhere (roles and Premium are enforced server-side from the DB, regardless of
  provider). An existing email/password account is only auto-linked to Google once its local email
  is verified (`account.accountLinking` with `trustedProviders: ["google"]`, still requiring a
  verified local address); otherwise Better Auth redirects to `/login?error=account_not_linked`
  and the page explains to sign in with the password then link Google from `/profile`.
- **Profile page** `/profile`: avatar (Google photo or initials), name, email, role/Premium badges,
  member since, last sign-in, login count, editable display name (`authClient.updateUser`),
  connected sign-in methods (email/password, Google), **Connect Google** for signed-in accounts
  (`linkSocial(..., errorCallbackURL: "/profile")`), change password for credential accounts, and
  **Set a password** for Google-only accounts (`POST /api/account/password` → `auth.api.setPassword`).
  The danger zone offers **Sign out all devices** (`authClient.revokeSessions`, revokes every
  session including the current one) and **Delete my account** (`authClient.deleteUser` enabled via
  `user.deleteUser.enabled`; confirmation by typing the account email plus the current password for
  credential accounts — Google-only accounts rely on a fresh session, else they are asked to sign
  in again). Deleting a user cascades their sessions, accounts, progress, attempts, entitlements,
  payments, access requests, login events, settings and reminder logs.
- **Error pages**: localized `not-found.tsx` (404 + home link), `error.tsx` (retry + home) and a
  minimal `global-error.tsx` fallback.
- **Loading states**: App Router `loading.tsx` boundaries use shared shimmer skeletons
  (`components/page-loading.tsx`) — a brand loader at the root, shell skeletons for the learner and
  admin areas (header card + panels + card grid), and a public content skeleton for `/{lang}/*`
  and legal pages. The `.skeleton` shimmer class lives in `globals.css` (theme-aware, reduced
  motion respected).
- **Security headers** (`next.config.ts`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera/microphone/
  geolocation/payment disabled), a CSP allowing self + Cloudflare Turnstile
  (`challenges.cloudflare.com`) and Google avatars (`*.googleusercontent.com`) with
  `frame-ancestors 'none'`, plus `poweredByHeader: false`.
- **Maintenance mode**: when enabled in `/admin/settings`, the maintenance screen replaces the
  landing page, all `/{lang}/*` public pages, `/register` and the whole learner area. `/login`,
  `/forgot-password`, `/reset-password`, `/legal/*` and `/admin/*` stay reachable so an admin can
  sign in and turn maintenance off.
- **Settings**: `UserSettings.examReminderDays` is editable in `/settings` (1/2/3/5/7 days before
  the exam, used by the reminder cron) and accepted by `PATCH /api/settings`. `UserSettings.darkMode`
  is controlled by the moon/sun icon next to the language switcher in the learner and admin
  headers: it flips the `dark` class on `<html>` with a gentle 220ms cross-fade
  (`theme-switching`), persists via `POST /api/account/theme`, and the server renders
  `<html class="dark">` from the setting on load (CSS variables + utility overrides in
  `globals.css`; `PATCH /api/settings` still accepts `darkMode` if provided).
- **Media uploads**: stored under `UPLOADS_DIR` (default `apps/web/uploads`; point it to a
  persistent volume when deploying outside Vercel-style serverless). SVG is no longer accepted
  (stored-XSS fix); `/api/media` serves files with `nosniff` + a sandboxed CSP and only exposes
  unreferenced files to ADMIN/EDITOR. `npm run db:cleanup-uploads` removes uploads older than 24h
  that no question media or theory body references (schedule it alongside the reminder cron).
- **CAPTCHA (Cloudflare Turnstile)**: optional bot check; enabled when both
  `TURNSTILE_SECRET_KEY` and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` are set in `apps/web/.env`
  (Turnstile has a free tier; `lib/captcha.ts` verifies tokens via siteverify, fail-closed).
  Better Auth's captcha plugin then requires the `x-captcha-response` header on `/sign-up/email`,
  `/sign-in/email` and `/request-password-reset` (login, register and forgot-password forms render
  the Turnstile widget and send the token); anonymous question reports and the B2B quote form send
  a `captchaToken` checked by `POST /api/reports` / `POST /api/organismes/demandes`. When the env
  vars are unset, widgets hide and all checks are skipped. The check scripts always send
  Cloudflare's dummy test token (`XXXX.DUMMY.TOKEN.XXXX`), which is ignored when captcha is
  disabled and accepted by Cloudflare's siteverify when the **test keys** are configured
  (site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`). With real
  keys configured, `db:check` sign-up/sign-in requests are rejected by the captcha check — use test
  keys locally and real keys in production.

## Becoming an admin

Put your email in `ADMIN_EMAILS` (comma-separated, case-insensitive) and restart:

```
ADMIN_EMAILS="you@example.com,other@example.com"
```

- **New account** — registering with a listed email creates the user as `ADMIN` immediately,
  so `/admin` works on the first page load.
- **Existing account** — sign out and sign in; the role is granted on sign-in.
- **Removing** an email does **not** demote anyone. Demotion stays manual:
  ```sql
  UPDATE User SET role='LEARNER' WHERE email='you@example.com';
  ```

## Adding questions (module by module)

1. Sign in as an admin (see above)
2. `/admin/questions/new` → pick submodule, type, status
3. Write French first, then switch language tabs and add translations
4. Mark exactly one correct answer (4 required)
5. Publish

The form refuses to save unless: French text present, exactly 4 options, exactly 1 correct.

## Premium access and Stripe

- **Free vs Premium**: `valeurs` (Principes et valeurs de la République) is free; the other
  modules (`institutions`, `droits`, `histoire`, `vivre`) and the mock exams are Premium.
  The free/premium status is an admin toggle on each module (`/admin/modules` → « Module premium »).
- **Offer**: “Accès Premium 3 mois — 6,99 € TTC”, one-time payment, no auto-renewal. Renewal is
  manual and extends from the current expiry when still active. Entitlements live in `Entitlement`;
  payments are recorded in `Payment` (no card data on our servers).
- **Single-device rule**: a learner account has one active session; a new sign-in deletes older
  learner sessions (admins/editors are exempt). Current device info is shown in `/settings`, and
  each sign-in is recorded in the login history used by admin tracking.
- **Learner invoices**: `/invoices` lists every checkout (pending, paid, expired, failed, refunded)
  with the Stripe invoice number and **View / PDF** links. Invoices are generated by Stripe via
  Checkout `invoice_creation`; older payments are synced lazily from Stripe when first opened.
  Manual/free Premium grants have no invoice.
- **Free-access requests**: learners who cannot pay submit a request on `/premium`; an admin
  reviews/approves (30 days, 90 days, 1 year, or unlimited) or denies it at
  `/admin/access-requests`.
- **Admin learner tracking**: `/admin/users` shows last login, current device/IP, Premium status
  and latest payment, with a filter for Premium access. `/admin/users/[id]` shows active sessions,
  login history, Premium entitlements (with revoke), payments/invoices, access requests, and a
  **Sign out all devices** control. `/admin/payments` has Premium-user and payment-ledger tabs with
  totals for active Premium accounts, collected/refunded amounts and pending/failed checkouts. The
  admin dashboard also summarises Premium accounts and recent payments.
- **Legal pages**: `/legal/mentions-legales`, `/legal/cgv`, `/legal/confidentialite`. Publisher,
  host and consumer-mediator details are configured in `/admin/settings` → « Informations légales »
  (empty fields show a clearly marked placeholder until filled).

### Stripe setup

1. In the Stripe Dashboard, create a product **“Civic — Accès Premium 3 mois”** with a one-time
   price of **6,99 EUR** (tax configuration per your VAT regime), enable invoices, and fill your
   business/tax details under Settings → Business and Billing → Invoicing (these details appear on
   the Stripe-generated invoice PDFs and hosted pages).
2. Set env vars in `apps/web/.env` (see `apps/web/.env.example`):
   `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PREMIUM_3M`.
   Checkout stays disabled unless all three hold real values (empty or `...` placeholder strings
   are treated as unconfigured); `/premium` shows « paiement indisponible » and
   `POST /api/billing/checkout` returns 503 `stripe_unavailable` otherwise.
3. Create a webhook endpoint `https://<your-domain>/api/webhooks/stripe` for
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
   `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`,
   `invoice.finalized` and `invoice.paid`.
4. Local testing:
   ```bash
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,charge.refunded,invoice.finalized,invoice.paid --forward-to localhost:3000/api/webhooks/stripe
   ```
   (or `--events "*"`). Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET` and restart the
   dev server.
5. Before going live: fill Administration → Paramètres → Informations légales (publisher,
   address, SIRET, publication director, contact email, host, consumer mediator) and have the
   legal documents reviewed by a qualified French professional.

## B2B licence & exports

- `/{lang}/organismes` presents the professional licence, a free 15-question sample
  (`GET /api/organismes/echantillon?format=json|csv|moodle`, one question per theme and
  pathway) and a quote request form (`POST /api/organismes/demandes`, stored in `B2BLead`,
  rate-limited per IP). Pricing copy lives in the locale files (`b2b.pricingValue` /
  `b2b.pricingBody`).
- `/admin/leads` (ADMIN-only) lists quote requests by status (NEW / CONTACTED / QUOTED / WON /
  LOST) and updates them via `PATCH /api/admin/leads/[id]`.
- `GET /api/admin/questions/export?format=json|csv|moodle[&exam=csp|cr|naturalisation]`
  (ADMIN/EDITOR) exports published questions with explanations, localized options, theme labels
  and revision dates; the `/admin/questions` page links to the three formats.
- Question reports: `POST /api/reports` (learner or anonymous; open reports deduped per
  user+question), reviewed at `/admin/reports` (ADMIN/EDITOR) via `PATCH /api/admin/reports/[id]`.

## Emails, reminders, changelog & polish

- **Emails (Resend)**: `apps/web/src/lib/email.ts` posts to the Resend API with plain `fetch`
  when `RESEND_API_KEY` and `EMAIL_FROM` are set (it no-ops silently otherwise). The HTML template
  is table-based with a preheader, brand header, bulletproof CTA and a plain-text alternative
  (`htmlToText`). For local testing without a verified sending domain, set `EMAIL_DEV_OUTBOX="1"`
  in `apps/web/.env`: emails are not sent but printed (including verification/reset links) to the
  dev-server console. Note: Resend's `onboarding@resend.dev` test sender only delivers to the
  Resend account owner's email until you verify a domain. Reviewing an
  access request (`PATCH /api/admin/access-requests/[id]`) sends an approval/denial email to
  the learner, localized to their `uiLanguage`; the reminder cron emails (Premium expiry, exam
  date, inactivity) are localized the same way and pass the user's language to `emailLayout`.
- **Rate limiting**: DB-backed via the `RateLimit` table (`key`, `count`, `lastRequest`),
  consumed atomically in `apps/web/src/lib/ip-rate-limit.ts` (fixed window, fail-open with an error
  log if the DB query fails, stale rows pruned after 24h). The same table backs Better Auth's
  `rateLimit.customStorage`: auth endpoints are limited per IP — sign-in/sign-up 10/60s,
  password reset/verification/change 5/300s, social link 10/300s, base 120/60s (client IP comes
  from `x-forwarded-for`/`x-real-ip`, so keep your proxy forwarding it). Enabled when
  `NODE_ENV=production`; override with `RATE_LIMIT_ENABLED=1|0`, and tune via
  `RATE_LIMIT_SIGNIN_MAX` (default 10), `RATE_LIMIT_SIGNIN_WINDOW` (default 60s),
  `RATE_LIMIT_ACTION_MAX` (default 5), `RATE_LIMIT_ACTION_WINDOW` (default 300s) in
  `apps/web/.env` (restart the server after changing them). Over-limit requests get HTTP 429 with
  an `X-Retry-After` header in seconds. App routes: anonymous reports `report:ip:*` and signed-in reports `report:user:*` 5/10min,
  B2B quote form 5/10min per IP, access requests 5/10min per user, checkout 10/10min per user,
  account password 5/10min per user.
- **Reminder cron**: `GET /api/cron/reminders` requires `Authorization: Bearer $CRON_SECRET`
  (or `x-cron-secret`). It sends day-accurate, per-day-idempotent reminders: Premium expiry
  3 days before the furthest active entitlement, exam-date reminders using
  `UserSettings.examReminderDays`, and a nudge after 2 days without activity when
  `streakReminderEnabled` is on. `ReminderLog` (`@@unique([userId, type, sentOn])`) claims each
  reminder before sending (and releases it if the email fails), so re-running the endpoint on the
  same UTC day sends nothing twice. `apps/web/vercel.json` schedules the route daily at 08:00 UTC
  on Vercel (Vercel Cron sends the `CRON_SECRET` bearer token automatically); any other cron host
  works with the same header.
- **Changelog**: `/{lang}/changelog` renders published `Changelog` entries;
  `/admin/changelog` (ADMIN/EDITOR) provides CRUD with per-language title/body (French
  required, other locales fall back to French).
- **Read-aloud**: `components/speak-button.tsx` uses the browser Web Speech API (per-locale
  voice) on practice/review, exam, results and public answers pages; it hides itself when
  speech synthesis is unavailable.
- **Hardening**: Stripe `charge.refunded` treats any refunded amount as a refund (payment
  marked refunded, Stripe entitlement revoked); `Entitlement(provider, providerRef)` is unique
  (verified no duplicates before `db push`); `/invoices` is paginated (25 per page); the
  privacy policy documents question-report and B2B-lead retention.
- **Resumable mock exams**: starting a mock test calls `POST /api/exam/start`, which creates a
  pending `Attempt` (`finishedAt: null`) with the question order and option order snapshot. The
  runner autosaves the live session to `Attempt.config.session` (`PATCH /api/exam/[id]`) on every
  answer/skip, warns before leaving, and `POST /api/exam/submit` finishes that same attempt (a
  second submit returns 409). Reloading `/exam/start/[mockTestId]` resumes the attempt with the
  same question, answers and countdown while `startedAt + durationSec` has not elapsed; expired
  unfinished attempts are cleaned up when the next one starts. Submitting without `attemptId`
  (create-at-submit) still works for scripts/tests.

## Verification

```bash
npm run typecheck    # core + web
npm run test         # core engine tests
npm run db:check     # exam distribution (40 + scaled 20/30) + flow/permission tests
```

`db:check` calls `check-flows.ts` and `check-premium.ts`, which need the dev server running on
port 3000, so start `npm run dev` in another terminal first. To run only the premium/session
checks: `npm run db:check-premium --workspace=@civic/db` (or `npm run db:check-premium` from the
repo root).

## Content notes

Answers, translations and explanations are written independently. The question *texts* come from the
public Ministry list; the option sets are not public, so these are original practice items.
The site is **not affiliated with the Ministère de l'Intérieur** — that disclaimer is on the landing page.

## Roadmap

- Bulk CSV import for questions (JSON/CSV/Moodle exports are available in admin)
- Expo app sharing `packages/core` with offline packs
- Donations (Stripe Payment Link) → premium later via `Entitlement`
