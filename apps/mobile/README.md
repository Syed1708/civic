# Civic mobile (Expo)

React Native app sharing `@civic/core` and `@civic/i18n` with the web app.
Expo Router drives the screens; the learner drawer mirrors the web `LearnerShell`.

## Run locally

From the repo root:

```bash
npm install
npm run mobile
```

The app needs the Next.js backend running in another terminal:

```bash
npm run dev   # http://localhost:3000
```

Create `apps/mobile/.env` (see `.env.example`) and set the API URL:

- iOS simulator / web: `http://localhost:3000`
- Android emulator: `http://10.0.2.2:3000`
- Physical device (Expo Go on the same Wi-Fi): `http://<your-lan-ip>:3000`

Expo CLI flags: in restricted networks use `npx expo start --offline` from
`apps/mobile` (skips Expo's network probes).

## Structure

```
src/app/          Expo Router routes
  (auth)/         login, register, forgot/reset password
  (app)/(drawer)/ learner drawer screens (dashboard … settings)
src/components/   shared UI and layout components
src/providers/    theme and language providers
src/lib/          API client, query client, formatting helpers
src/theme/        color tokens (mirrors apps/web globals.css), typography
```

## Checks

```bash
npm run typecheck --workspace=mobile
```
