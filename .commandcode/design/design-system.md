# Civic Design System

**Register:** Product (app UI, admin back-office, public exam guides and landing).

Source of truth for tokens: `apps/web/src/app/globals.css` (`@theme` block for light, `.dark` overrides for the night theme). Utilities compile against CSS custom properties, so every surface, text, accent, status and control color flips theme without component-level overrides.

## Direction

Warm editorial study desk: parchment canvas, espresso ink, copper actions, Newsreader display headings, Inter for UI. Dark theme is warm study-at-night (near-black espresso surfaces with cream text and a soft copper accent), not an inversion of light mode.

## Color system

Neutrals are warm (hue ~55-75, low chroma). Contrast verified with WCAG math: all body pairs >= 4.5:1, field borders >= 3:1.

| Role | Token | Light OKLCH / hex | Dark OKLCH / hex |
|---|---|---|---|
| Canvas | `--color-canvas` | `oklch(0.972 0.006 70)` `#f8f5f1` | `oklch(0.165 0.012 55)` `#130d09` |
| Surface | `--color-surface` | `oklch(0.995 0.003 75)` `#fffdfb` | `oklch(0.205 0.013 55)` `#1c1612` |
| Muted surface | `--color-surface-muted` | `oklch(0.955 0.008 70)` `#f4efea` | `oklch(0.245 0.014 55)` `#261f1a` |
| Strong surface | `--color-surface-strong` | `oklch(0.925 0.01 68)` `#ebe5df` | `oklch(0.295 0.015 55)` `#332b26` |
| Hairline | `--color-line` | `oklch(0.895 0.009 65)` `#e1dbd6` | `oklch(0.33 0.014 55)` `#3b342f` |
| Strong hairline | `--color-line-strong` | `oklch(0.84 0.011 65)` `#d0c9c3` | `oklch(0.43 0.016 55)` `#574e48` |
| Field border | `--color-field-border` | `oklch(0.625 0.012 55)` `#8e8681` | `oklch(0.585 0.016 55)` `#847973` |
| Ink | `--color-ink` | `oklch(0.235 0.014 55)` `#231c18` | `oklch(0.96 0.008 75)` `#f5f1ec` |
| Soft ink | `--color-ink-soft` | `oklch(0.365 0.014 55)` `#453d38` | `oklch(0.86 0.012 70)` `#d6d0c9` |
| Muted | `--color-muted` | `oklch(0.47 0.012 55)` `#605955` | `oklch(0.72 0.014 65)` `#aba39c` |
| Primary fill | `--color-primary` | `oklch(0.532 0.155 42)` `#b2450c` | `oklch(0.55 0.15 42)` `#b64c1b` |
| Primary hover | `--color-primary-hover` | `oklch(0.462 0.14 42)` `#953500` | `oklch(0.49 0.14 42)` `#9e3e0e` |
| Primary active | `--color-primary-active` | `oklch(0.4 0.12 42)` `#7a2a01` | `oklch(0.43 0.12 42)` `#83330d` |
| Accent (text/icons) | `--color-accent` | `oklch(0.5 0.155 42)` `#a83a00` | `oklch(0.8 0.115 58)` `#f5ab71` |

**Brand scale** (soft tints, borders, decorative): `--color-brand-50` to `--color-brand-900`. Light ramp `#fff4e6 #fee5ca #facc9f #f0a66c #e88040 #d95f19 #c54f0d #b2450c #953500 #7a2a01`; dark ramp `#2f1a11 #422213 #5d2f19 #804224 #c56a3e #d06d3d #c05624 #b14b1d #943b12 #762e0d`.

**Status scales** (`--color-ok-*`, `--color-bad-*`, `--color-warn-*`, 50-900):
- ok: light 600 `#287b46`, 700 `#1b6236`, 50 `#eaf8ed`; dark 600 `#2f814c`, 700 `#8cd9a1`, 50 `#132518`.
- bad: light 600 `#c12d30`, 700 `#9e2225`, 50 `#ffefed`; dark 600 `#c13234`, 700 `#ffaba3`, 50 `#341816`.
- warn: light 600 `#9f6713`, 700 `#845011`, 50 `#fef4e3`; dark 600 `#9d671c`, 700 `#eabb79`, 50 `#2c210e`.
- info (chart): light `#0e6f81`, dark `#65b2c4`.

Dark strategy: surfaces step up in lightness (`canvas` < `surface` < `muted` < `strong`), borders are subtle light warm hairlines, accent text becomes light peach for contrast, solid primary stays deep enough for white label text (>= 5:1). Theme switch uses `html.dark` (stored per user in `UserSettings.darkMode`).

## Typography

- Display / headings: `--font-display` = Newsreader (loaded via `next/font` in `apps/web/src/app/layout.tsx`), applied to all `h1` and `.font-display`. For `lang="bn"` and RTL (`ar`, `ps`) the display family falls back to Noto Sans Bengali / Noto Naskh Arabic.
- Body / UI: `--font-sans` = Inter, plus `--font-bengali` (Noto Sans Bengali), `--font-arabic` (Noto Naskh Arabic).
- Scale: hero `2.4rem` -> `3.25rem`; page h1 `1.65rem` -> `2rem` (semibold, tracking `-0.015em`); section h2 `1.875rem` -> `2.15rem`; modal/panel title `1.9rem`; card headings `0.95rem`; body `0.875rem` (14px) / long copy `1.05rem`; meta `0.75rem`; dashboard labels `0.6875rem` uppercase with `0.12em` tracking. Weights 400/500/600.

## Spacing and layout

- Tailwind 4px base; primary steps 4px micro, 16px card padding/gap, 36px section rhythm (`py-14` / `py-16`).
- Shells: fixed sidebar `17rem` with logical properties (`start`/`end`, `border-e`, `ps-`), header `h-16`, icon controls `size-10` (40px), inputs/buttons `h-11` (44px) minimum touch target.
- Content: learner/admin main centered `w-full max-w-[1480px] px-4 sm:w-[92%] sm:px-0 lg:w-[86%]`; public pages `sm:w-[90%] lg:w-[85%]`.

## Component tokens

- Radius: cards `--radius-card: 1.125rem` (`rounded-card` via `.card`), controls `rounded-xl` (12px), compact `rounded-lg` (10px), badges/status pills `rounded-full` only.
- Elevation: `--shadow-card` subtle hairline + ambient; `--shadow-lift` on hover; dark theme uses inset top highlight + deeper, tighter shadow.
- Focus: `:focus-visible` outline `2px solid var(--color-accent)`, offset 2px; inputs add `focus:border-accent` + `focus:ring-4 ring-accent/15`.
- Field border uses `--color-field-border` (3:1+ against surface); inputs/selects/textarea share height 44px, `bg-surface`, `border-field-border`.
- `.card` = surface + line border + card radius + shadow; `.lift` = 240ms hover translate/shadow/border; `.module-tile` consumes authored DB hex via `--module-color` and adapts it for light/dark with `color-mix`.

## Buttons

- `primary`: `bg-primary text-white shadow-sm`, hover `bg-primary-hover`, active `bg-primary-active`; heights 36 / 44 / 48 (`sm`/`md`/`lg`), `font-semibold`, `active:scale-[0.98]`.
- `secondary`: `bg-brand-50 text-accent border-brand-200`, hover `bg-brand-100`.
- `outline`: `bg-surface text-ink border-line`, hover `border-line-strong bg-surface-muted`.
- `ghost`: transparent, hover `bg-surface-strong text-ink`.
- `danger`: `bg-bad-600 text-white`, hover `bg-bad-600/90`.
- All controls disabled at `opacity-50` with `pointer-events-none`.

## Motion

- Micro interactions: 150ms ease-out (colors, transform).
- Hover lift: 240ms `cubic-bezier(0.16, 1, 0.3, 1)`.
- Entrance `.animate-in` / `.stagger`: 340ms `cubic-bezier(0.16, 1, 0.3, 1)`, 60ms stagger steps.
- Theme crossfade: 220ms color/border/shadow transition while `html.theme-switching` is applied; disabled under `prefers-reduced-motion: reduce`.
- Skeleton shimmer 1.4s.

## Anti-references

No purple/indigo gradients, no glassmorphism cards, no pill-shaped buttons as house style, no nested cards, no hardcoded `bg-white`/`bg-stone-*` surfaces that break dark mode, no pure inversion dark theme, no uppercase eyebrow on every section.

## Not yet tokenized

- Google logo SVG hex colors inside `auth-form.tsx` (third-party brand mark).
- Standalone email HTML palette in `apps/web/src/lib/email.ts` (inline hex for email clients).
- `global-error.tsx` / `opengraph-image.tsx` static hex fallbacks.
- Admin-authored module hex colors stored in DB (consumed through `.module-tile` / `--module-color`).
