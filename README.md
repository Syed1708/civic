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

# 5. run
npm run dev                 # http://localhost:3000
```

Google sign-in appears only when both Google env vars are set.

If port 3000 is held by an old server:

```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000 -State Listen).OwningProcess -Force
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Next.js dev server on :3000 (via turbo) |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` across `core` and `web` |
| `npm run test` | 20 engine tests (vitest) |
| `npm run db:push` | Apply the Prisma schema |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:seed` | Seed modules, submodules, questions |
| `npm run db:studio` | Prisma Studio |
| `npm run db:check` | Exam-distribution check + flow tests |

## The exam is the constraint

- 40 questions, 45 minutes, **32/40** to pass
- 28 knowledge + 12 situational questions
- Fixed per-submodule quotas enforced by `packages/core/src/exam.ts`:

| Module | Total |
|---|---|
| Principes et valeurs | 11 |
| Droits et devoirs | 11 |
| Histoire, géographie, culture | 8 |
| Institutions | 6 |
| Vivre en société | 4 |

`buildExam()` honours every quota and is deterministic per seed, so results are testable.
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
| Landing / auth | `/`, `/login`, `/register` |
| Learn | `/dashboard`, `/modules`, `/modules/[code]` |
| Practise | `/practice/[code]/[[...submodule]]` — instant feedback |
| Review | `/review` — spaced-repetition queue |
| Exam | `/exam` → `/exam/[id]` (score, per-module breakdown, full correction) |
| Progress | `/progress` |
| Settings | `/settings` — language pair, daily goal, exam date, reminders |
| Admin | `/admin`, `/admin/questions`, `/admin/questions/new`, `/admin/questions/[id]` |

Admin access requires `role = ADMIN` or `EDITOR` on the user row.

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

## Verification

```bash
npm run typecheck    # core + web
npm run test         # 20 engine tests
npm run db:check     # exam distribution over 200 seeds + flow/permission tests
```

`db:check` calls `check-flows.ts`, which needs the dev server running on port 3000,
so start `npm run dev` in another terminal first.

## Content notes

Answers, translations and explanations are written independently. The question *texts* come from the
public Ministry list; the option sets are not public, so these are original practice items.
The site is **not affiliated with the Ministère de l'Intérieur** — that disclaimer is on the landing page.

## Roadmap

- Bulk CSV import/export for questions
- Question report queue (`Report` model is in the schema, UI pending)
- Email reminders (Resend) using `examDate` / `streakReminderEnabled`
- Expo app sharing `packages/core` with offline packs
- Donations (Stripe Payment Link) → premium later via `Entitlement`
