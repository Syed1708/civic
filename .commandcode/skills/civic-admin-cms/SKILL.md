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
- `ExamType`: `CSP|CR|NAT`, only `label{Fr,Bn,En,Ar}`.
- `AttemptAnswer` stores `optionIds Json?` (array of chosen option ids; `optionId` kept as legacy).
- Not yet in the schema (planned): `ExamConfig`, localized submodule descriptions,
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
components/admin/admin-shell.tsx      sidebar + top bar + sign out
components/admin/module-form.tsx      client create/edit form
components/admin/module-actions.tsx   reorder + delete buttons
(admin)/admin/page.tsx                dashboard
(admin)/admin/modules/*               list, new, edit
(admin)/admin/questions/*             moved from the old learner group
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
6. **Mock tests** — `ExamConfig` + quotas, auto-scaled 20/30/40 from the official 40 template,
   pass mark from config instead of `PASS_MARK`.
7. **Settings / users / reports** — roles, `Report` queue, i18n cleanup.

Always update this status list when a phase lands.

## Gotchas

- `toExamQuestion` uses `submodules[0]`; keep one submodule per question as an invariant.
- `resolveLang` defaults to `bn`; module/submodule labels fall back to French via `pickLabel`.
- `updateQuestion` recreates options + media inside one interactive `$transaction`; keep it that way.
- Answers are `optionIds: string[]` (empty = unanswered); `scoreExam` uses exact-set match, so a
  single-choice question with a stray extra selection scores wrong.
- Tests/scripts hardcode 40 questions / 32 pass / 45 min. Update them with mock-test work.
- Deleting a module is blocked while submodules exist; deleting a submodule is blocked while
  questions reference it. Explain the blocker in the UI error.
- Removing a part or deleting a question prunes unreferenced uploads (`deleteUploadByUrl` in
  `lib/uploads.ts`): it counts remaining `QuestionMedia.url` refs first, so a URL shared by a
  duplicated question is kept. `url` is nullable now — guard it when rendering.
