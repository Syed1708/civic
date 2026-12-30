---
name: civic-mobile
description: Build or extend the Civic Expo mobile app at apps/mobile — Expo SDK 58 + Expo Router learner app sharing @civic/core and @civic/i18n, native theme tokens, and /api/mobile endpoints on the Next.js backend. Use when working on the React Native/Expo app, its screens, auth, navigation, or the web-to-Expo conversion.
---

# Civic Mobile (Expo)

Repo-specific playbook for the React Native app being converted from the web app.
The approved, full plan lives in `references/plan.md` — read the relevant phase before
starting work and keep this file's status list current.

## Non-negotiables

- **One phase at a time.** Implement a phase, verify it in the running app, report, and stop
  for confirmation before the next phase (project taste).
- **Never edit taste files** (`.commandcode/taste/`). Read them; do not write.
- **No commit trailer** unless asked (see taste).
- **Verified = rendered/behaving in the running app**, not just typecheck green. If a visual
  check is impossible, say so explicitly and give the exact manual step.
- All UI strings go through `useLang().t(...)`; new strings go into all five locales together.
- Keep `apps/web` working — it stays the website and backend. Do not break web routes while
  extracting shared builders.

## Environment (Windows / this repo)

- PowerShell blocks `npm.ps1` — invoke `npm.cmd` / `npx.cmd`.
- The agent shell may set `NODE_ENV=production`, which makes npm omit/prune devDependencies:
  set `$env:NODE_ENV='development'` before `npm install`, `npm run …`, and `npx expo …`.
- In restricted networks Expo CLI hangs on its network probe: use `--offline`.
  `--offline` is mutually exclusive with `--host`, `--lan`, `--localhost`, `--tunnel`.
- Background `expo start` via the shell runner may hang unless stdin is closed
  (`< NUL` in cmd). Stop servers when done.

```powershell
$env:NODE_ENV='development'; & npm.cmd install --include=dev
$env:NODE_ENV='development'; & npm.cmd run typecheck
& npm.cmd run test
cd apps/mobile
$env:NODE_ENV='development'; & npx.cmd expo export --platform android   # verify Metro bundle
$env:NODE_ENV='development'; & npx.cmd expo start --offline --web      # dev server :8081
```

Root scripts: `npm run mobile`, `mobile:android`, `mobile:ios`. No `dev` script in
`apps/mobile` so root `npm run dev` stays web-only.

## Layout

```
apps/mobile/
  app.json                      name Civic, slug civic, scheme "civic"
  metro.config.js               monorepo watchFolders + nodeModulesPaths
  src/app/                      Expo Router routes (src/app root)
  src/theme/                    tokens.ts (hex), color.ts, ThemeProvider.tsx
  src/providers/                LanguageProvider.tsx (i18n + dir)
  src/lib/                      api.ts, api-errors.ts, query-client.ts, format.ts
  src/components/ui/            Text, Button, Card, Input, Chip, Switch, Badge,
                                Progress, Skeleton, PageHeader, EmptyState, Screen,
                                Logo, ModuleIcon, IconButton, ThemeToggle, LanguageSwitcher
  src/components/layout/        nav-items.ts, DrawerHeader.tsx, LearnerDrawer.tsx,
                                PlaceholderScreen.tsx
packages/core/src/mobile.ts     mobile API DTO contract types (single source of truth)
packages/core/src/format.ts     formatClock, percent, formatPoints (web re-exports them)
packages/core/src/{exam,session,srs,language,types}.ts   pure engine reused by mobile
packages/i18n/src/              translator + fr/bn/en/ar/ps dictionaries
apps/web/src/                   Next.js site + backend (new /api/mobile routes here)
```

## Route tree

```
src/app/_layout.tsx                  fonts (16 weights) + Query/Theme/Language + Stack
src/app/index.tsx                    redirect → /dashboard (Phase 2 makes it auth-aware)
src/app/+not-found.tsx
src/app/(auth)/_layout.tsx
src/app/(auth)/{login,register,forgot-password,reset-password}.tsx   placeholders → Phase 2
src/app/(app)/_layout.tsx            Stack (guard placeholder → Phase 2)
src/app/(app)/(drawer)/_layout.tsx   Expo Router Drawer (custom LearnerDrawer + DrawerHeader)
src/app/(app)/(drawer)/{dashboard,modules,theory,exam,review,progress,
                        premium,invoices,profile,settings}.tsx        placeholders
```

Stack screens to add inside `(app)` (pushed over the drawer, with back navigation):
`modules/[code].tsx`, `modules/[code]/theory/[submodule].tsx`, `practice/[code].tsx`,
`exam/[mockTestId].tsx`, `exam/result/[attemptId].tsx`.

Route groups (`(app)`, `(drawer)`) contribute nothing to URLs, so drawer screens resolve to
`/dashboard`, `/modules`, etc. — matching the web paths.

## Mobile conventions

- **Theme**: `src/theme/tokens.ts` mirrors `apps/web/src/app/globals.css` (oklch → hex, light
  and dark). If the web palette changes, reconvert (OKLCH→OKLab→sRGB) and update both palettes.
  Use `useTheme()` `{ colors, shadow, isDark, toggle, setMode }`. No NativeWind — compose RN
  `StyleSheet` and `src/components/ui/*` primitives. Cards use `radius.card` (18), surface/line
  colors, shadow.
- **i18n / RTL**: `useLang()` exposes `{ lang, dir, t, setLang }`. Direction is explicit:
  `flexDirection: dir === "rtl" ? "row-reverse" : "row"`, and `Text` sets `writingDirection` +
  `textAlign` from the text's language (pass `lang` for mixed FR/translation lines). Do **not**
  call `I18nManager.forceRTL` (runtime switch needs a restart).
- **Typography**: always use `src/components/ui/Text.tsx` (`variant`, `tone`, `lang`, `weight`,
  `align`) rather than raw RN `Text`. Families map via `fontFamilyFor(lang, kind, weight)`:
  Inter (sans), Newsreader (display), Noto Sans Bengali (`bn`), Noto Naskh Arabic (`ar`/`ps`).
  Fonts load in `src/app/_layout.tsx` from `@expo-google-fonts/<family>/<weight>` subpaths —
  never import the package root (it pulls every weight into the bundle).
- **API client**: `src/lib/api.ts` — `apiFetch<T>(path, { method, body, headers, signal })`,
  `ApiError { status, code }`, `getApiUrl()` (reads `EXPO_PUBLIC_API_URL`), `absoluteUrl(path)`,
  `configureApi({ getCookie, onUnauthorized })`. Phase 2 wires `getCookie` to the Better Auth
  cookie and `onUnauthorized` to sign-out/redirect. Map error codes with
  `localizeApiError(code, t)` (`src/lib/api-errors.ts`).
- **Server state**: TanStack Query via `src/lib/query-client.ts` (staleTime 30s, no retry on
  4xx, refetch on AppState active). Local prefs: AsyncStorage keys `civic_theme_mobile`,
  `civic_lang_mobile` (default lang `bn`).
- **Shared core**: import exam/session/SRS/scoring/language helpers from `@civic/core`; never
  duplicate them in the app. Add/adjust mobile payload types in `packages/core/src/mobile.ts`
  first, then implement server routes to match.
- **React versions**: mobile pins `react@19.3.0` (RN 0.88), web pins `19.3.1`; let npm nest
  mobile's copy — don't force a single hoisted version.

## Navigation imports (Expo Router 58 quirk)

Expo Router 58 bundles its own React Navigation fork. Importing types/actions from the external
`@react-navigation/*` packages gives incompatible duplicate types (and actions that don't match):

- `Drawer`, `type DrawerContentComponentProps` → `expo-router/drawer`
- `DrawerActions` → `expo-router/react-navigation`
- `useRouter`, `useNavigation`, `usePathname`, `Href`, `Redirect`, `Stack` → `expo-router`

## Backend conventions for mobile endpoints (Phase 2/3)

- Authenticated routes under `apps/web/src/app/api/mobile/**`: `const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });`
  then resolve language/settings via server libs (`getLang()`, `getSettings`).
- Reuse server helpers — do not re-query ad hoc: `content.ts` (`getModulesWithCounts`,
  `getModuleByCode`, `getPublishedTheory`, `getPublishedTheoryCatalog`, `getQuestionsForModule`,
  `getQuestionsForSubmodule`, `getMockTestQuestions`, `toExamQuestion`), `progress.ts`
  (`getProgressOverview`, `getUserLearningProgress`, `getStreak`, `getDailyCount`), `access.ts`
  (`getPremiumStatus`, `getModuleAccessMap`, `hasPremiumAccess`), `settings.ts`,
  `exam-configs.ts`, `exam-session.ts` (`sanitizeOptionOrders`, `applyOptionOrders`,
  `readDurationSec`), `labels.ts` (`pickLabel`), `site-settings.ts`, `premium-shared.ts`,
  `admin-mock-tests-shared.ts` (`passMarkFor`).
- Extract shared builders (`lib/dashboard.ts`, `lib/exam-results.ts`) and refactor the existing
  web pages to use them so web and mobile payloads can't drift. Add `lib/mobile-api.ts`
  (`requireMobileUser`, json error, ISO serialization).
- Endpoints (full table in `references/plan.md` Phase 3): `GET config` (public), `me`,
  `dashboard`, `progress`, `modules`, `modules/[code]`, `theory`, `theory/[submoduleCode]`,
  `practice/[code]?submodule=`, `review`, `exam`, `exam/[mockTestId]`,
  `exam/results/[attemptId]`, `profile`, `premium`, `invoices`, `POST billing/sync`.
  Responses typed by `@civic/core` `mobile.ts` (dates ISO strings).
- Reuse existing write endpoints: `POST /api/practice/answer`, `POST /api/exam/start`,
  `PATCH /api/exam/[id]`, `POST /api/exam/submit`, `PATCH /api/settings`,
  `POST /api/account/theme`, `POST /api/account/password`, `POST /api/access-requests`,
  `POST /api/reports`, and all `/api/auth/*`.
- **Auth (Phase 2 — implemented)**: `@better-auth/expo@1.7.30` is pinned to match
  `better-auth@1.7.30` in both `apps/web` and `apps/mobile`. Server (`apps/web/src/lib/auth.ts`):
  `expo()` plugin **before** `nextCookies()`, trustedOrigins for `${MOBILE_SCHEME}://` and
  `"exp://*"` (`MOBILE_SCHEME` env defaults to `civic`). Keep existing database hooks; the single-session
  rule means mobile login signs out a learner's web session (accepted for v1). Mobile
  (`src/lib/auth-client.ts`): `createAuthClient` + `expoClient({ scheme: "civic",
  storagePrefix: "civic", storage: SecureStore })`; `authClient.getCookie()` feeds `configureApi`
  so `apiFetch` attaches the session cookie. `SessionProvider` (`useSession`, guard `isPending`,
  401 → `onUnauthorized` clears cache + signs out); `(auth)` and `(app)` layouts redirect by
  session. Public `GET /api/mobile/config` returns registration/maintenance/announcement,
  google/captcha/email flags and default languages (`MobileConfig`).
- **Captcha**: when Turnstile env vars are configured, auth endpoints require
  `x-captcha-response` — build the WebView Turnstile bridge on mobile auth screens. Signed-in
  `POST /api/reports` does not need captcha.
- **Billing**: reuse `POST /api/billing/checkout` with `platform: "mobile"` → success/cancel
  URLs `civic://premium?...`; open with `WebBrowser.openAuthSessionAsync(url, "civic://premium")`
  then `POST /api/mobile/billing/sync`. Invoice buttons open Stripe hosted/PDF URLs.
- **Media**: `/api/media/...` requires the session cookie — pass the `Cookie` header to
  `expo-image`/`expo-video`/`expo-audio`; if a player lacks header support, add a short-lived
  media token query param on `/api/media`.

## Phases / status

1. **Phase 1 — Expo scaffold + foundation** — DONE. `apps/mobile` created on SDK 58; theme
   tokens, fonts, providers, API/query shell, UI primitives, drawer shell + placeholders; core
   contract types + formatters; root scripts/README. Verified: typecheck (core/web/mobile),
   36 core tests, Android Metro export (16 font assets), Expo web `/` + `/dashboard` SSR 200
   and web bundle compiled.
2. **Phase 2 — Better Auth for Expo + auth screens** — DONE. Server `expo()` + trusted origins
   + `GET /api/mobile/config`; mobile `auth-client` (SecureStore), `SessionProvider` +
   route guards (`index`, `(auth)`, `(app)`), login/register/forgot/reset screens (Google
   button, Turnstile native WebView bridge in `TurnstileWidget.native.tsx` with web stub,
   loading/error/blocked states), drawer sign-out + signed-in user card, 401 hook. Verified:
   typecheck, 36 core tests, Android + web Metro exports; live API E2E against Next dev
   (signup/signin/get-session/signout, bad origin → 403 `INVALID_ORIGIN`, reset request with
   `redirectTo: civic://reset-password` → 200, `/api/mobile/config`). Real Turnstile token + Google
   OAuth round-trip still need a device/browser.
3. **Phase 3 — Mobile JSON API + shared builders + billing hooks** — DONE. Added
   `lib/mobile-api.ts` (`requireMobileContext`, settings/premium/user/session serializers,
   `jsonError`, `allowedModuleCodes`, `questionLanguageSettings`), `lib/dashboard.ts`
   (`getLearnerDashboardData`, `serializeOverview`; refactored `/dashboard` + `/progress`),
   `lib/review.ts` (`getDueReviewQuestions`; refactored `/review`), `lib/exam-results.ts`
   (`getAttemptResult`; refactored `/exam/[id]` result page). New routes under
   `apps/web/src/app/api/mobile/`: `me`, `dashboard`, `progress`, `modules`,
   `modules/[code]`, `theory`, `theory/[submoduleCode]`, `practice/[code]`, `review`, `exam`,
   `exam/[mockTestId]`, `exam/results/[attemptId]`, `profile`, `premium`, `invoices`,
   `POST billing/sync` (next to public `config`). `ModulesPayload` gained `moduleStats`;
   `getLatestMockTestAttempts` returns `attemptId`; `createPremiumCheckout` accepts
   `returnUrls` and `POST /api/billing/checkout` accepts `platform: "mobile"` →
   `civic://premium?...`; mobile `api-errors.ts` maps `not_found`. Verified: full typecheck,
   36 core tests, live authenticated E2E against running Next dev (all routes 200; unauth
   `me` 401; invalid mock test 400; invalid result 404; billing sync invalid body 400;
   `examPrep` 40 questions + `resume`; result 40 answers; web `/dashboard`, `/progress`,
   `/exam`, `/exam/[id]` SSR 200 after refactor).
4. **Phase 4 — Learner core screens** — DONE. Query hooks in `src/lib/queries.ts`
   (`useMe`, `useDashboard`, `useProgress`, `useModules`, `useModule`, `useTheoryCatalog`,
   `useTheory`, `usePractice`, `useReview`). Components in `src/components/learn/`:
   `Bilingual`, `QuestionMedia` (expo-image/expo-video/expo-audio with auth `Cookie` headers via
   `useMediaHeaders`), `SpeakButton` (expo-speech), `ReportQuestionButton` (modal → `/api/reports`),
   `PremiumLock`, `RichText` (`@native-html/render`), `PracticeRunner` (single/multi, reveal,
   best-effort `/api/practice/answer`, summary), `StatCard`, `PremiumUpsell`, `RecentAttemptsCard`;
   `DetailHeader`, `QueryError`, `ScreenSkeleton`, `TextLink`. Screens replaced:
   `(drawer)/dashboard`, `modules`, `theory`, `review`, `progress`; new stack routes
   `(app)/modules/[code].tsx`, `(app)/modules/[code]/theory/[submodule].tsx`,
   `(app)/practice/[code].tsx`. Added deps `expo-video`, `expo-audio`, `expo-speech`,
   `@native-html/render` (config plugins for video/audio auto-added by expo install). Verified:
   full typecheck, 36 core tests, Android Metro export (4,901 modules). Live device visual check
   still needed via Expo Go.
5. **Phase 5 — Mock exams** — DONE. Query hooks `useExamCatalog`, `useExamPrep`
   (staleTime 0, no focus refetch), `useExamResult`. Drawer catalog
   `(drawer)/exam` (premium lock, type groups, mock cards, pass mark, last-attempt badge),
   stack routes `(app)/exam/[mockTestId]` + `(app)/exam/result/[attemptId]`, shared
   `ExamRunner` (`components/learn/ExamRunner.tsx`): intro/resume banner, start via
   `POST /api/exam/start` + `createSession`, core session actions (`answerCurrent`,
   `skipCurrent`, `advance`, `canSkip`, `remainingMs`, `sessionAnswerMap`), French-only
   questions, single/multi choice, timer + auto-submit, debounced autosave
   `PATCH /api/exam/[id]` (flushed on AppState background), question-map modal,
   finish/leave confirm dialogs, `usePreventRemove` + Android `BackHandler` + disabled
   gesture guard, `POST /api/exam/submit` with 409 `already_submitted` handling,
   result hero/breakdown/correction cards; dashboard/progress `RecentAttemptsCard` rows
   now open the result screen. Added 5 exam i18n keys (`resume*`, `leave*`) across all
   five locales. Verified: full typecheck, 36 core tests, Android Metro export
   (4,905 modules), live API E2E with a temporary premium learner (catalog 3 groups,
   40-question prep, start, autosave, resume preserves answered/skipped/queue, submit
   40/40 passed, result 40 answers/5 modules, web result page 200, duplicate submit
   409, prep resume cleared, catalog latest-attempt updated, temp user cleaned up).
   Device visual/gesture check in Expo Go still needed.
6. **Phase 6 — Profile, settings & drawer polish** (banners, maintenance, theme/lang sync) —
   pending.
7. **Phase 7 — Premium checkout, invoices, app icon/splash, README polish** — pending
   (Civic icon/splash/adaptive assets were already replaced during Phase 4 loader work).

Always update this status list when a phase lands. Per-phase detail + the full verification
matrix are in `references/plan.md`.

## Gotchas

- `Input` ref uses `ComponentRef<typeof TextInput>` (RN 0.88 changed TextInput typing);
  `forwardRef<TextInput>` fails typecheck.
- `npx expo export --platform android` is the quickest way to verify the monorepo + Metro
  without a device; write output outside the repo (scratchpad) or delete it.
- SSR HTML for the Expo web route is blank content until fonts load client-side (`RootLayout`
  returns `null` until `useFonts` resolves) — don't mistake that for a crash. Verify in a real
  browser/Expo Go for visual behavior.
- `agent-browser` is not installed in this environment; don't fall back to other browser
  automation tools without asking. Manual verification via Expo Go is the fallback.
- To test auth APIs locally when real Turnstile/Resend keys are in `apps/web/.env`: temporarily
  create `apps/web/.env.local` (gitignored, higher priority, overrides with blank values
  `TURNSTILE_SECRET_KEY=`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY=`, `RESEND_API_KEY=`, `EMAIL_FROM=`),
  restart `next dev`, run tests, then delete `.env.local`. An empty `set VAR=` in cmd / `$env:VAR=''`
  in PowerShell *deletes* the env var, so Next falls back to `.env`.
- Simulate the native auth client with `expo-origin: civic://` (no `Origin` header): Better Auth's
  `expo()` plugin maps it to the origin header. Wrong `expo-origin` → 403 `INVALID_ORIGIN`.
  PowerShell 5.1 `Invoke-WebRequest -Headers @{ Cookie = ... }` silently drops the Cookie header;
  use `curl.exe -H "Cookie: ..."` for get-session checks.
- To authenticate a curl test against `/api/mobile/*` without the app: read a `Session.token`
  from MySQL, sign it with HMAC-SHA256 using `BETTER_AUTH_SECRET`, base64 the signature, then
  send `better-auth.session_token=<encodeURIComponent(token + "." + signature)>` as the Cookie
  header. Phase 3 routes all go through `requireMobileContext()` from `lib/mobile-api.ts`
  (session + settings + lang + access map) and return 401 via `jsonError("unauthorized", 401)`;
  serialize Dates with `iso()` / `serializeSettings` / `serializePremium`.
- Auth error "Invalid authorizationURL" after password login: do **not** pass `callbackURL` to
  `authClient.signIn.email` on mobile. Better Auth sets `redirect: true` with `url = callbackURL`
  whenever `callbackURL` is present; the Expo client then treats the response as an OAuth
  redirect, calls `/expo-authorization-proxy` with the `civic://` URL, and the server rejects it
  (HTTPS required). Keep `callbackURL` only for `signUp.email` (verification email link) and
  `signIn.social` (real OAuth).
- `react-native-webview` has no web support: keep `TurnstileWidget.tsx` (web stub) and
  `TurnstileWidget.native.tsx` (WebView bridge) split so Expo web exports still bundle.
- Theory HTML: use **`@native-html/render`** (API-compatible successor of deprecated
  `react-native-render-html`, which still declares `defaultProps` on function components that
  React 19 ignores). Custom `img` renderer props typed via `ComponentProps<CustomBlockRenderer>`;
  media sources accept `{ uri, headers: { Cookie } }` from `useMediaHeaders()`.
- Practice/Review queries use `refetchOnWindowFocus: false` (and `staleTime: 0`) so shuffled
  options don't change mid-session. `PracticeRunner` invalidates only
  `["mobile","dashboard"]`, `["mobile","progress"]`, `["mobile","modules"]` after a persisted
  answer — never the active practice/review query key.
- `DetailHeader` handles safe-area top inset for stack detail screens (root `(app)` Stack uses
  `headerShown: false`); drawer screens get their `DrawerHeader` automatically.
- Exam write routes are the existing `/api/exam/start`, `PATCH /api/exam/[id]` and
  `/api/exam/submit` endpoints (mobile cookie works; premium required). `usePreventRemove` is
  re-exported from `expo-router` and returns `disablePrevention`: guard the live exam with it,
  call `disablePrevention()` before `router.replace` to the result (or after confirming leave),
  and disable stack gesture with `<Stack.Screen name="exam/[mockTestId]" options={{ gestureEnabled: false }} />`.
  Android hardware back is also caught by `BackHandler` because native-stack back handling can
  bypass the JS hook.
- `ExamRunner` autosave sends the raw core `ExamSession` object in `{ session }` to
  `PATCH /api/exam/[id]`; debounce ~500ms and flush on AppState change to background so
  killing/reopening resumes the same question, answers and deadline. `useExamPrep` must keep
  `refetchOnWindowFocus: false` + `staleTime: 0` so it is fresh on open and doesn't refetch
  while an exam is live.
- Typed routes regenerate into `.expo/types/router.d.ts` when `expo export` / `expo start` runs;
  run export before final typecheck after adding new route files so `router.push/replace`
  objects for new `/exam/...` paths are typed.
- Turnstile site key + localhost: the widget WebView uses `https://localhost` as baseUrl unless
  `EXPO_PUBLIC_API_URL` is https, to avoid mixed-content blocking of Cloudflare's script. Real
  site keys must allow the matching domain (test keys accept any).
- Stripe/OAuth deep links depend on app scheme `civic`; test cancel + success round trips.
- Theory HTML is sanitized server-side (`sanitizeRichHtml`); render with
  `react-native-render-html` + custom renderers (auth headers on images) and check tables.
- Offline packs and native IAP are explicitly out of scope for v1; don't add them ad hoc.
