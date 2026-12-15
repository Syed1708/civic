---
name: civic-admin-cms
description: Build or extend the Civic admin panel at /admin — modules, submodules, theory, questions, mock tests, and admin CRUD APIs. Use when working on admin pages, the admin shell, content models, or seed-only content that needs an authoring UI in this repo.
---

# Civic Admin CMS

Repo-specific playbook. The learner-facing app lives in `apps/web` (Next.js 16 App Router,
Turbopack). Content is authored in the admin shell; learners consume it via `lib/content.ts`.

## Non-negotiables

- **Never edit taste files** (`.commandcode/taste/`). Read them; do not write.
- **No commit trailer** unless the user asks (see taste).
- **Do not run `prisma db push`** without backing up / explicit approval. There is no migration
  history; renaming columns can lose data.
- Keep each phase shippable and additive. The user works one phase at a time.
- Run `npm run typecheck --workspace=web` and `npm run build --workspace=web` after changes.
  Lint is currently broken (ESLint 10 / eslint-plugin-react mismatch) — do not chase it.

## Route groups

```
apps/web/src/app/(app)/...            learner shell (SiteHeader) — dashboard, modules, exam, ...
apps/web/src/app/(admin)/admin/...    admin shell (AdminShell sidebar) — /admin/**
apps/web/src/app/api/admin/...        admin write APIs
```

- Admin routes use their own layout: `(admin)/admin/layout.tsx` calls `requireAdmin()` and
  renders `components/admin/admin-shell.tsx`.
- Admins are redirected to `/admin` from `(app)/layout.tsx` and from `/login` / `/register`.
  Do not add an admin link to the learner `SiteHeader`.
- `requireAdmin()` redirects: no session → `/login`, learner → `/dashboard`.
- APIs repeat the gate explicitly: `getSession()` + `isAdminRole(role)` → `403 {error:"forbidden"}`.

## Data model (Prisma, `packages/db/prisma/schema.prisma`)

- `Module`: `code @unique`, `order`, localized `label{Fr,Bn,En,Ar}`, `description{Fr,Bn,En,Ar}`,
  `icon`, `color`, `submodules`, `examTypes` (`ModuleExamType`).
- `Submodule`: `code @unique`, `moduleId`, `order`, localized `label{Fr,Bn,En,Ar}`,
  `examQuota`, single un-localized `description`, `questions` (`QuestionSubmodule`).
- `Question` / `Option`: flat localized `text{Fr,Bn,En,Ar,Ps}`, `explanation*`, `Question.kind`
  (`KNOWLEDGE|SITUATION`), `Question.type` (`SINGLE_CHOICE|MULTIPLE_CHOICE`),
  `status` (`DRAFT|REVIEW|PUBLISHED|RETIRED`), `media` (`QuestionMedia` = ordered **parts**:
  `kind` `TEXT|IMAGE|VIDEO|AUDIO`, order by `position`; `TEXT` uses localized `text*`, media uses
  nullable `url`/`mimeType` + localized `alt*`). The UI labels these "Parties de la question".
- `ExamType`: `CSP|CR|NAT`, only `label{Fr,Bn,En,Ar}`; has one `config` (`ExamConfig?`).
- `ExamConfig` (1:1 with `ExamType`, `examTypeId @unique`): `questionCount` (default 40),
  `durationSec` (2700), `passRatio` (0.8), `isActive`. Seeded defaults: CSP 20q/30min,
  CR 30q/40min, NAT 40q/45min. Quotas come from `Submodule.examQuota` and are scaled to
  `questionCount` by `scaleTemplate()` (largest remainder) in `packages/core/src/exam.ts`;
  situation constraints are keyed by `SITUATION_SUBMODULE_CODES`.
- `MockTest` (belongs to `ExamConfig`, per exam type): `order` (displayed as `Examen blanc #{order + 1}`),
  `isActive`, `questions` (`MockTestQuestion`: `{ mockTestId, questionId, position }`,
  `onDelete: Cascade` on test, `Restrict` on question). Mock tests are pre-generated and **not
  seeded** — admins generate N per exam type at `/admin/mock-tests/[examTypeId]`; sets are fixed
  (regenerate replaces the set). Deleting a test renumbers siblings; inactive tests are hidden.
- `Attempt` records optional `mockTestId` (`onDelete: SetNull`); `Attempt.config` snapshots
  `{ mockTestId, mockTestNumber, examTypeCode, questionCount, durationSec, passRatio }`; results
  fallback reads the snapshot `passRatio` and shows `Examen blanc #N`.
- `AttemptAnswer` stores `optionIds Json?` (array of chosen option ids; `optionId` kept as legacy).
- Not yet in the schema (planned): localized submodule descriptions,
  `labelPs` on modules/submodules.
- No `ps` columns on Module/Submodule/ExamType — `pickLabel` returns French for `ps`. Do not
  pretend `ps` is supported there.

## Server/client boundary (common failure)

`"use client"` modules cannot export functions that server components call. Importing a client
module from a server component and invoking its function produces:

> Attempted to call X() from the server but X is on the client.

- Put shared constants/types/helpers used by both server and client in a **plain** module
  (e.g. `lib/admin-content-shared.ts`).
- Server-only writes live in `lib/admin-*.ts` with `import "server-only";`.
- Client components (`*-form.tsx`, `*-actions.tsx`) may import shared plain modules.
- Server pages may **render** client components and **pass props**, but must not call their
  exported functions.

## Existing admin pieces

```
lib/admin-content.ts          server-only module CRUD + validation
lib/admin-content-shared.ts   MODULE_ICONS, ModuleFormValues, emptyModuleValues (client-safe)
lib/admin-questions.ts        type-aware question CRUD + validation (media, atomic update, delete)
api/admin/modules/route.ts            POST create
api/admin/modules/[id]/route.ts       PATCH, DELETE
api/admin/modules/reorder/route.ts    POST { id, direction }
api/admin/questions/...               POST create, PATCH update, DELETE
lib/exam-configs.ts                    server-only exam types/configs/quota/mock-test queries
lib/admin-mock-tests.ts                ExamConfig upsert + MockTest generate/regenerate/delete/reorder
lib/admin-mock-tests-shared.ts         client-safe form values, quota preview and item-row helpers
api/admin/mock-tests/[examTypeId]/route.ts  PATCH config
api/admin/mock-tests/items/route.ts         POST generate N tests
api/admin/mock-tests/items/[id]/route.ts    PATCH active, DELETE
api/admin/mock-tests/items/[id]/regenerate/route.ts  POST
api/admin/mock-tests/items/reorder/route.ts POST { id, direction }
components/admin/admin-shell.tsx      sidebar + top bar + sign out
components/admin/module-form.tsx      client create/edit form
components/admin/module-actions.tsx   reorder + delete buttons
components/admin/mock-test-form.tsx   client config form + live scaled quota preview
components/admin/mock-test-items.tsx  client generator + catalog row actions
(admin)/admin/page.tsx                dashboard
(admin)/admin/modules/*               list, new, edit
(admin)/admin/questions/*             moved from the old learner group
(admin)/admin/mock-tests/*            list + edit per exam type (config + catalog)
```

Patterns:
- API route: auth gate → `request.json()` (400 on parse fail) → `validateX` (422) → server lib
  (`try/catch` → 400 with `error.message`) → `NextResponse.json`.
- Server page: query with Prisma directly; `getLang()` + `pickLabel(lang, row)` for labels.
- Client form: local state → `fetch` → `router.push`/`router.refresh()`; disable while saving;
  surface `data.error`; reorder/delete buttons call the API then `router.refresh()`.
- Reorder is normalization: fetch siblings ordered, swap two entries, rewrite every `order` in a
  transaction (handles duplicate orders).

## Recipe: add CRUD for a content entity

1. If it needs new columns, stop and do a schema phase first (`db push` with approval),
   regenerate the Prisma client, then continue.
2. Add payload interface + `validateX` + `createX` / `updateX` / `deleteX` / `reorderX` to
   `lib/admin-content.ts`. Guard deletes on referencing rows and throw a readable message.
3. Add `api/admin/<entity>/route.ts` (POST), `[id]/route.ts` (PATCH/DELETE), and
   `api/admin/<entity>/reorder/route.ts` if reorder applies. Copy the auth gate exactly.
4. Add the route under `(admin)/admin/<entity>/`:
   - `page.tsx` server list (Prisma + `pickLabel`),
   - `new/page.tsx` and `[id]/page.tsx` server pages rendering a client form,
   - a `*-form.tsx` client component following `module-form.tsx`,
   - a `*-actions.tsx` client component for reorder/delete.
5. Put any values/types needed by both the server page and the client form in a plain shared
   module, never in the `"use client"` file.
6. Update `AdminShell` NAV: remove the `soon` flag for the new section.
7. Verify: `npm run typecheck --workspace=web`, `npm run build --workspace=web`, then exercise
   the pages as an admin.

## Phases / status

1. **Admin shell** — done.
2. **Modules CRUD** — done.
3. **Submodules CRUD** — done (`/admin/submodules`, embedded on module edit, reorder/delete).
4. **Theory** — done: `Theory` model, localized rich text (TipTap HTML, sanitized with
   `sanitize-html`) per submodule, uploads in `apps/web/uploads/` served by
   `GET /api/media/[...path]`, learner page at `/modules/[code]/theory/[submodule]`.
5. **Questions** — done: type-aware validation (`SINGLE_CHOICE` 1 correct,
   `MULTIPLE_CHOICE` ≥2), media (image/video/audio, localized alt) uploads/external URLs,
   option add/remove (≥2), atomic `updateQuestion`, duplicate/delete, multi-select scoring
   (`optionIds: string[]`) across session/runners/practice/exam submit.
6. **Mock tests** — done: `ExamConfig` per `ExamType` plus a `MockTest` catalog (pre-generated
   fixed sets in `MockTestQuestion`). Admin `/admin/mock-tests/[examTypeId]` edits config and
   generates numbered tests; learner `/exam` lists active tests grouped by exam type →
   `/exam/start/[mockTestId]` loads the stored set; submit scores `{ mockTestId, answers }`
   against the stored set with the config `passRatio`, records `Attempt.mockTestId` + snapshot;
   `check-flows.ts` covers generation, toggle/reorder/regenerate/delete, fixed-set submissions,
   and snapshots.
7. **Settings / users / reports** — roles, `Report` queue, i18n cleanup.

Always update this status list when a phase lands.

## Gotchas

- `toExamQuestion` uses `submodules[0]`; keep one submodule per question as an invariant.
- `resolveLang` defaults to `bn`; module/submodule labels fall back to French via `pickLabel`.
- `updateQuestion` recreates options + media inside one interactive `$transaction`; keep it that way.
- Answers are `optionIds: string[]` (empty = unanswered); `scoreExam` uses exact-set match, so a
  single-choice question with a stray extra selection scores wrong.
- Mock tests are fixed, pre-generated question sets tied to an `ExamConfig`; admins generate them
  at `/admin/mock-tests/[examTypeId]` (start empty, not seeded). Inactive tests/configs are hidden
  from the picker and rejected by `/api/exam/submit`. Deleting a question is blocked while it is in
  a mock test. Quotas scale from `Submodule.examQuota`; `EXAM_TEMPLATE` remains the official
  40-question reference. `check-flows.ts` generates and cleans up its own mock tests.
- Deleting a module is blocked while submodules exist; deleting a submodule is blocked while
  questions reference it. Explain the blocker in the UI error.
- Removing a part or deleting a question prunes unreferenced uploads (`deleteUploadByUrl` in
  `lib/uploads.ts`): it counts remaining `QuestionMedia.url` refs first, so a URL shared by a
  duplicated question is kept. `url` is nullable now — guard it when rendering.
