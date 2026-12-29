# Civic → React Native (Expo) app plan

## Locked decisions

- **Add alongside, don't replace.** New Expo app at `apps/mobile`; `apps/web` stays the website + backend (API, Prisma, Better Auth, Stripe).
- **Online-first.** All data from JSON APIs with React Query caching; no offline packs in v1 (architecture leaves room for them).
- **Scope:** learner app + auth (login/register/reset, dashboard, modules/theory, practice, review, mock exams + results, progress, profile, settings, premium/invoices). Admin + public marketing pages stay web-only.
- **Premium:** reuse existing Stripe Checkout, opened in an in-app browser, deep-link back to `civic://premium` and sync.
- **Shared code:** consume `@civic/core` and `@civic/i18n` as-is; add shared mobile API contract types + small pure formatters to `@civic/core`.
- **UI:** native React Native design system mirroring the web tokens (no NativeWind — Tailwind v4 oklch + class dark mode doesn't map cleanly). Expo Router **Drawer** mirrors `LearnerShell` (10 nav items, brand header, user card); stack screens for detail/practice/exam runners.
- **i18n / RTL:** reuse `translator()` from `@civic/i18n` + `isRtl()` from core in a mobile `LanguageProvider`; explicit direction-aware styles (`row-reverse`, `textAlign`, `writingDirection`) — do **not** use `I18nManager.forceRTL` (runtime language switch needs app restart).
- **Auth:** Better Auth's Expo integration (`@better-auth/expo` client + server `expo()` plugin, Expo SecureStore cookie storage). App API calls go through one `apiFetch` wrapper that attaches the Better Auth cookie.
- **Build order:** implement one phase at a time, verify each phase in the running app before the next (project taste).

## Dependencies (install with `npx expo install` so SDK pins are correct)

`expo-router`, `expo-secure-store`, `expo-linking`, `expo-web-browser`, `expo-font`, `expo-splash-screen`, `expo-speech`, `expo-image`, `expo-video`, `expo-audio`, `expo-status-bar`, `expo-network` (optional), `react-native-safe-area-context`, `react-native-screens`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-svg`, `lucide-react-native`, `@react-native-async-storage/async-storage`, `@react-native-community/datetimepicker`, `react-native-render-html`, `@tanstack/react-query`, `@better-auth/expo` (match installed `better-auth` 1.7.x), `react-native-webview` (Turnstile widget when captcha is enabled), `@expo-google-fonts/inter`, `@expo-google-fonts/newsreader`, `@expo-google-fonts/noto-sans-bengali`, `@expo-google-fonts/noto-naskh-arabic`.

---

## Phase 1 — Expo scaffold + mobile foundation

**New app `apps/mobile`** (Expo Router + TypeScript, workspaces already include `apps/*`):
- `app.json`: name Civic, slug `civic`, scheme **`civic`**, portrait, placeholder splash/icon until Phase 7.
- `metro.config.js`: monorepo config — `watchFolders: [repoRoot]`, `resolver.nodeModulesPaths: [apps/mobile/node_modules, repoRoot/node_modules]`.
- `tsconfig.json`: extends `expo/tsconfig.base`, `paths: { "@/*": ["./src/*"] }`.
- `package.json` scripts: `start`, `android`, `ios`, `typecheck`, `lint` (do **not** add `dev` so the root `npm run dev` stays web-only).
- `apps/mobile/.env.example`: `EXPO_PUBLIC_API_URL=http://localhost:3000` (device: LAN IP; Android emulator: `http://10.0.2.2:3000`).
- Root `package.json`: add `mobile`, `mobile:android`, `mobile:ios` scripts; root `.gitignore`: add `.expo/`; README mobile section (brief).
- Risk: web pins `react@19.3.1`; let npm nest the Expo-required React version under `apps/mobile/node_modules` and confirm one React in the bundle.

**Shared core additions** (`packages/core`):
- `src/format.ts`: move pure `formatClock`, `percent`, `formatPoints` from `apps/web/src/lib/utils.ts`; re-export them from `lib/utils.ts` so web imports don't change. Add tests in `packages/core/tests/core.test.ts`.
- `src/mobile.ts`: pure DTO/contract types for every mobile API payload (`MePayload`, `DashboardPayload`, `ModulesPayload`, `ModulePayload`, `TheoryPayload`, `PracticePayload`, `ReviewPayload`, `ExamCatalogPayload`, `ExamPrepPayload`, `AttemptResultPayload`, `ProfilePayload`, `PremiumPayload`, `InvoiceListPayload`, `MobileConfig`) with dates as ISO strings. Export from `src/index.ts`.

**Mobile `src/` foundation:**
- `src/theme/tokens.ts`: light + dark palettes converted 1:1 from `apps/web/src/app/globals.css` oklch values (light lines 10–69, dark 451–510) to hex; radii (`card = 18`), shadows, type scale. `ThemeProvider` persists dark mode in AsyncStorage (later synced with `UserSettings.darkMode`).
- `src/providers/LanguageProvider.tsx`: `{ lang, setLang, t, dir }` using `@civic/i18n` `translator`; persisted in AsyncStorage pre-login, synced to `UserSettings.uiLanguage` after login.
- `src/lib/api.ts`: `apiFetch<T>()` (base URL, JSON, cookie header, `ApiError { status, code }`, 401 hook), `getApiUrl`, `absoluteMediaUrl`; port `lib/api-errors.ts` code→i18n map.
- `src/lib/query-client.ts`: TanStack Query client (staleTime ~30s, retry skip on 4xx, refetch on AppState focus).
- Fonts loaded in root layout with `expo-font` + SplashScreen held until fonts/prefs ready: Inter (sans), Newsreader (display), Noto Sans Bengali (bn), Noto Naskh Arabic (ar/ps).
- UI primitives in `src/components/ui/`: `Button` (primary/secondary/ghost/outline/danger, sm/md/lg), `Card`, `Input`/`Label`, `Select`/chips, `Switch`, `Badge`, `Progress`, `Skeleton`, `EmptyState`, `PageHeader`, `ModuleIcon` (lucide icon map + module color tint), `Logo`.
- Route skeleton: `app/_layout.tsx` (providers + Stack), `app/(auth)/*` placeholders, `app/(app)/_layout.tsx` guard placeholder, `app/(app)/(drawer)/_layout.tsx` custom drawer matching `LearnerShell` nav (`nav.dashboard`, `nav.modules`, `nav.theory`, `nav.exam`, `nav.review`, `nav.progress`, `nav.premium`, `nav.invoices`, `nav.profile`, `nav.settings`) + placeholder screens.
- Navigation tree: root Stack → `(auth)` stack and `(app)` stack; inside `(app)` the `(drawer)` group holds the 10 main screens; stack screens placed at `(app)/modules/[code].tsx`, `(app)/modules/[code]/theory/[submodule].tsx`, `(app)/practice/[code].tsx`, `(app)/exam/[mockTestId].tsx`, `(app)/exam/result/[attemptId].tsx` (pushed over the drawer with back navigation).
- Header inside drawer screens: menu button, premium badge, dark-mode toggle, language switcher (mirrors `LearnerShell`).

**Verify:** `npm install`, `npm run typecheck`, `npm run test`; `npx expo start` → drawer shell renders in Expo Go with fonts, dark/light toggle, language switch (incl. RTL direction), no console warnings; `npm run dev` web unaffected.

---

## Phase 2 — Better Auth for Expo + auth screens

**Server (`apps/web`):**
- Add `@better-auth/expo` to `apps/web/package.json` (version matching the installed `better-auth` 1.7.30; confirm which exports that version ships — server `expo()` plugin + client `expoClient`).
- `src/lib/auth.ts`:
  - `trustedOrigins: ["civic://", /exp:\/\/.*/]` (env tunable, e.g. `MOBILE_SCHEME`).
  - Add `expo()` plugin **before** `nextCookies()` (which must stay last).
  - Keep existing `databaseHooks` untouched (note: learner single-session rule means signing in on the phone signs out the learner's web session — accepted existing rule for v1).
- New `src/app/api/mobile/config/route.ts` (public, no auth): `{ registrationEnabled, maintenanceMode, maintenanceMessage, announcement, googleEnabled, captchaEnabled, captchaSiteKey }` — used by login/register and the bootstrap gate.

**Mobile:**
- `src/lib/auth-client.ts`: `createAuthClient({ baseURL: EXPO_PUBLIC_API_URL, plugins: [expoClient({ scheme: "civic", storagePrefix: "civic", storage: SecureStore })] })`; export `useSession`, `signIn`, `signUp`, `signOut`, and a `getAuthCookie()` helper (expoClient cookie API, or read the SecureStore entry it writes) consumed by `apiFetch`.
- Screens `(auth)/login`, `register`, `forgot-password`, `reset-password`:
  - email/password forms, localized errors, loading/disabled states, password min 8 hint.
  - Google button only when `googleEnabled`; `signIn.social({ provider: "google", callbackURL: "/" })` via expo browser flow.
  - Captcha: when `captchaEnabled`, render Cloudflare Turnstile inside a `react-native-webview` HTML bridge, receive token via postMessage, send as `x-captcha-response` header on sign-in/sign-up/request-reset (mirrors web captcha plugin requirement).
  - Email verification: show localized "verify email" notice when sign-in requires it; resend via `authClient.sendVerificationEmail`; v1 opens the email link on web and the app refreshes session on focus.
  - Forgot/reset: call `requestPasswordReset({ email, redirectTo: "civic://reset-password" })`; `reset-password` route reads `token` from deep link and calls `resetPassword`. Fallback if deep-link redirect is rejected: open web reset page in in-app browser.
- `SessionProvider` in `app/_layout.tsx` / `(app)/_layout.tsx`: `useSession()` + guard with `<Redirect href="/login" />`; clear Query cache on sign-out; handle 401 from `apiFetch` by signing out and redirecting.

**Verify:** running app + local web server: sign in persists across app reload (SecureStore), authenticated API call succeeds with cookie, sign out works; register blocked when registration disabled; forgot/reset deep link works; Google button appears only when configured; no secrets in logs.

---

## Phase 3 — Mobile JSON API + shared server builders + billing hooks

**Server helpers (`apps/web/src/lib/`):**
- `mobile-api.ts`: `requireMobileUser()` (session + settings + lang via `getLang()`), `json()` error helper, `iso()` date serialization.
- Extract shared builders so web pages and API cannot drift:
  - `dashboard.ts`: `getLearnerDashboardData(userId, lang, role)` combining `getModuleAccessMap`, `getProgressOverview`, `getUserLearningProgress`, `getStreak`, `getDailyCount`, `getSettings`. Refactor `app/(app)/dashboard/page.tsx` and `progress/page.tsx`.
  - `exam-results.ts`: `getAttemptResult(attemptId, userId, lang)` (score, totals, pass ratio, mock test number, per-module breakdown, per-answer correction data). Refactor `app/(app)/exam/[id]/page.tsx`.
- Reuse existing helpers: `content.ts` (`getModulesWithCounts`, `getModuleByCode`, `getPublishedTheory`, `getPublishedTheoryCatalog`, `getQuestionsForModule`, `getQuestionsForSubmodule`, `getMockTestQuestions`, `toExamQuestion`), `progress.ts`, `access.ts`, `settings.ts`, `exam-configs.ts` (`getActiveMockTest`, `getActiveMockTestsGrouped`, `getLatestMockTestAttempts`), `exam-session.ts` (`sanitizeOptionOrders`, `applyOptionOrders`, `readDurationSec`, `isAttemptOpen`), `labels.ts` (`pickLabel`), `site-settings.ts`, `premium-shared.ts`, `admin-mock-tests-shared.ts` (`passMarkFor`).

**New routes under `apps/web/src/app/api/mobile/`** (all `getSession`-gated unless noted; responses typed by `@civic/core` `mobile.ts`):

| Route | Payload / reuse |
|---|---|
| `GET config` | public flags (Phase 2) |
| `GET me` | user, settings, premium (`getPremiumStatus`), access map, session device info, site flags |
| `GET dashboard` | `getLearnerDashboardData` + premium |
| `GET progress` | same aggregates (overview, learning, streak, dailyCount, goal) |
| `GET modules` | `getModulesWithCounts` + learning progress + access map |
| `GET modules/[code]` | `getModuleByCode` + `getUserLearningProgress` + access |
| `GET theory` | `getPublishedTheoryCatalog` + access |
| `GET theory/[submoduleCode]` | `getPublishedTheory` (403 `premium_required` if module locked), module/submodule labels |
| `GET practice/[code]?submodule=` | `getModuleByCode`, `getQuestionsForModule`/`Submodule`, language settings; 403 if locked |
| `GET review` | same due-queue query as `app/(app)/review/page.tsx` (30 max, access-filtered) → `ExamQuestion[]` + language settings |
| `GET exam` | premium flag; `getActiveMockTestsGrouped`, `getLatestMockTestAttempts`, `passMarkFor`, exam type labels |
| `GET exam/[mockTestId]` | `getActiveMockTest`, `getMockTestQuestions` + `applyOptionOrders`, resume payload `{ attemptId, session }` from open `Attempt` (same logic as `exam/start/[mockTestId]/page.tsx`), config |
| `GET exam/results/[attemptId]` | `getAttemptResult` (ownership check) |
| `GET profile` | user meta, `memberSince`, `lastLoginAt`, `loginCount`, linked accounts |
| `GET premium` | `getPremiumStatus`, `formatPremiumPrice`, `isStripeCheckoutEnabled`, latest access request |
| `GET invoices?page=` | paginated payments + lazy `ensurePaymentInvoice` hosted/PDF URLs |
| `POST billing/sync` | `syncCheckoutSession(sessionId, userId)` → `{ confirmed, premium }` |

**Reuse existing write endpoints (no changes needed):** `POST /api/practice/answer`, `POST /api/exam/start`, `PATCH /api/exam/[id]`, `POST /api/exam/submit`, `PATCH /api/settings`, `POST /api/account/theme`, `POST /api/account/password`, `POST /api/access-requests`, `POST /api/reports` (authenticated users need no captcha), all `/api/auth/*`.

**Billing tweak:** `createPremiumCheckout` accepts optional `returnUrls` (default unchanged web URLs); `POST /api/billing/checkout` accepts `platform: "mobile"` → `success_url: civic://premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`, `cancel_url: civic://premium?checkout=cancelled`.

**Verify:** authenticated requests (cookie from app login) for every route against `npm run dev`; compare payloads to web pages; click through web pages after builder refactors (no regressions); `npm run typecheck`; `npm run db:check` still passes.

---

## Phase 4 — Learner core screens (mobile)

- Query hooks in `src/lib/queries.ts`: `useMe`, `useDashboard`, `useModules`, `useModule`, `useTheoryCatalog`, `useTheory`, `usePracticeQuestions`, `useReview`, `useProgress` (React Query keys, invalidation after answering).
- Screens replacing placeholders:
  - **Dashboard**: premium upsell banner, daily-goal card, accuracy/streak/due cards, per-module mastery bars, recent attempts, weak areas + review CTA (port `app/(app)/dashboard/page.tsx`).
  - **Modules** list → **Module detail** (`(app)/modules/[code].tsx`): submodule cards with theory/practice actions, mastery bars, premium lock.
  - **Theory** catalog + **reader** (`modules/[code]/theory/[submodule].tsx`): `react-native-render-html` on sanitized HTML from `getPublishedTheory`; theme-aware base styles, custom renderers for `img` (expo-image + auth headers), `a` (expo-web-browser), tables; RTL support.
  - **Practice**: port `components/practice-runner.tsx` logic — single/multi choice, draft selection, instant reveal with `gradeAnswer` from `@civic/core`, explanation, `SpeakButton`, `ReportQuestionButton`, best-effort `POST /api/practice/answer` (send `elapsedMs`), summary + restart.
  - **Review**: `GET /api/mobile/review` → same runner; localized empty state.
  - **Progress**: metrics + per-module accuracy + recent attempts.
- Shared components: `Bilingual` (French primary + chosen translation, per-line `dir`/`writingDirection`), `QuestionMedia` (TEXT card; IMAGE via `expo-image` with `Cookie` header; VIDEO `expo-video`; AUDIO `expo-audio`; if a player lacks header support, add a short-lived media token query option to `/api/media`), `SpeakButton` (`expo-speech`, locales fr-FR/bn-BD/en-GB/ar-SA/ps-AF, stop on unmount), `ReportQuestionButton` (reason + message → `POST /api/reports`), `PremiumLock`.
- Every screen: skeleton loader, error + retry, pull-to-refresh, empty states (taste: no blank loading).
- **Verify:** in Expo Go — dashboard numbers match web; module list/detail/theory render (incl. Bengali/Arabic RTL and dark mode); practice persists progress (web reflects it); review queue updates; locked modules show PremiumLock; media + read-aloud work.

---

## Phase 5 — Mock exams (mobile)

- **Exam catalog** (`(drawer)/exam`): port `app/(app)/exam/page.tsx` — premium gate, exam type groups, mock test cards with pass mark, last attempt badge.
- **Prep + runner** (`(app)/exam/[mockTestId].tsx`): port `components/exam-runner.tsx`:
  - Intro/rules screen with stats + start button; resume banner when API returns an open attempt.
  - Start: `POST /api/exam/start` with `optionOrders`; seed `createSession(questionIds, { durationSec, now: startedAt })` from `@civic/core`.
  - Runner state machine from core: `currentQuestionId`, `answerCurrent`, `skipCurrent`, `canSkip`, `advance`, `remainingMs`, `sessionProgress`, `sessionAnswerMap`; countdown interval + auto-submit at 0; question types single/multi (validate button for multi); French-only display in exam (as web); speak/report.
  - Navigator modal with answered/skipped/remaining grid; confirm-finish modal; `usePreventRemove`/back-handler guard while exam is live; autosave `PATCH /api/exam/[id]` on session changes (debounced ~1s); AppState-aware timer refresh.
  - Submit: `POST /api/exam/submit` (`{ mockTestId, attemptId, answers }`), handle 409 `already_submitted`, `router.replace` to result.
- **Result** (`(app)/exam/result/[attemptId].tsx`): `GET /api/mobile/exam/results/[attemptId]` — pass/fail hero, score, per-module breakdown bars, per-question correction cards (chosen vs correct, explanation, media, speak, report).
- **Verify:** start exam → answer/skip → kill & reopen app → resume same question/answers/timer; let timer reach 0 → auto-submit; manual finish confirmation; result matches web score for same attempt; expired attempt cleanup.

---

## Phase 6 — Profile, settings & shell polish

- **Profile** (`(drawer)/profile`): `GET /api/mobile/profile`; avatar/initials, role/premium/verified badges, member since, last login, login count; edit display name (`authClient.updateUser`); connected sign-in methods + connect Google when configured; change password (`changePassword`); set password for Google-only (`POST /api/account/password`); sign out all devices (`revokeSessions`); delete account (`deleteUser` with typed-email + password confirmation modal, same rules as `profile-danger-zone.tsx`).
- **Settings** (`(drawer)/settings`): initial from `GET /api/mobile/me`; UI language chips, question language pair chips, show-French/show-translation switches with live bilingual preview (`SAMPLE_FRENCH`/`SAMPLE_TRANSLATIONS`), daily goal stepper (5–200), exam date (`@react-native-community/datetimepicker`), reminder switches + days; Save → `PATCH /api/settings`, then `setLang(uiLanguage)`; device info card from session info.
- **Drawer/header:** announcement banner, email-verification banner + resend, premium crown badge, user card; dark-mode toggle (`POST /api/account/theme` + theme provider), language switcher (synced to settings), sign-out; maintenance screen gate from `/api/mobile/config` or `/me`; `+not-found`.
- **Verify:** settings changes persist and show on web for same account; language switch re-renders whole UI + RTL; dark mode persists across reload; profile/security/delete flows work; banners appear/clear correctly.

---

## Phase 7 — Premium, invoices & release polish

- **Premium** (`(drawer)/premium`): `GET /api/mobile/premium`; status/expiry text, plan card + price, feature list; T&C + withdrawal-waiver checkboxes → `POST /api/billing/checkout { acceptTerms: true, waiveWithdrawal: true, platform: "mobile" }` → `WebBrowser.openAuthSessionAsync(url, "civic://premium")` → parse `session_id` → `POST /api/mobile/billing/sync` → refresh; cancelled state; access-request form (`POST /api/access-requests` + latest request status); link to invoices.
- **Invoices** (`(drawer)/invoices`): `GET /api/mobile/invoices?page=` with status badges, amount, number; View/PDF buttons open Stripe hosted/PDF URLs via `expo-web-browser`.
- **Polish:** app icon / adaptive icon / splash from Civic logo (1024 icon, splash per Expo config), `app.json` metadata, deep-link handling for `civic://reset-password` and `civic://premium`, README mobile setup section, optional `eas.json` (preview/dev profiles) — no store submission in this phase.
- **Final verification matrix** (below).

---

## Verification

Commands (from repo root):
- `npm install` (after workspace changes)
- `npm run typecheck` — now includes `apps/mobile` (`turbo run typecheck`)
- `npm run test` — core tests (incl. new format/contract tests)
- `npm run db:check` — with `npm run dev` running in another terminal
- `npx expo start` in `apps/mobile` (plus `npx expo-doctor`)
- On Windows: Expo Go on a physical phone over LAN (`EXPO_PUBLIC_API_URL=http://<LAN-IP>:3000`) or Android emulator (`http://10.0.2.2:3000`); iOS simulator unavailable.

Manual smoke matrix (run against local web server, both light + dark, fr/bn/ar):
1. Register/login/logout, wrong password error, forgot/reset via deep link.
2. Dashboard → module → theory → practice (single + multi, wrong + right, summary) → progress reflects on web.
3. Review queue: answer a wrong question, see it appear due.
4. Mock exam: start, answer, skip, navigate grid, autosave, kill/reopen resume, finish early, timeout auto-submit, result corrections match web.
5. Premium gate on locked modules/exams; checkout cancel path and success path (Stripe test mode) → entitlement active without re-login; invoice links open.
6. Settings: language pair, show French/translation, daily goal, exam date, reminders — verify web reflects them; dark mode + language switch from drawer.
7. Profile: name change, password change, revoke sessions, delete account confirmation.
8. Maintenance mode / registration disabled / Turnstile enabled (production-like env) behave correctly.
9. No console warnings / no redbox errors on any screen; web app still builds and passes `typecheck` + `db:check`.

## Explicitly out of scope (v1)

- Offline packs / expo-sqlite sync (future; API-shaped DTOs + React Query cache leave room).
- Native in-app purchases (App Store / Play need their own billing flow — note before store submission).
- Admin area and public marketing/guide/free-quiz/B2B pages.
- Push notifications/local reminders (existing email cron unchanged).
- Simultaneous learner sessions (existing single-session rule signs out the web session on mobile login).

## Risks / things to confirm during implementation

- `@better-auth/expo` export surface/version must match installed `better-auth` 1.7.30 — check its README/exports right after install before wiring `expo()`/`expoClient`/`getCookie()`.
- Email verification/reset deep-link redirects depend on `trustedOrigins` + `redirectTo`; keep the web-browser fallback.
- Turnstile-enabled environments require the WebView captcha bridge on auth screens.
- Media auth headers may differ per Expo media package; fallback is a short-lived signed token query param on `/api/media`.
- Rich HTML in theory can contain tables; confirm `react-native-render-html` handles them acceptably or simplify table rendering.
- OAuth/Stripe deep-link return needs the `civic` scheme to round-trip on both platforms (test cancel + success explicitly).
