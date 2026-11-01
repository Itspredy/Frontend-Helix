# Workout app frontend

Expo SDK 57 app for importing public workout videos, reviewing routines, saving a local offline video, and training through timed sets and rest.

## Configure before running against a backend

`EXPO_PUBLIC_API_URL` is set to `https://fitsaver-api-production.up.railway.app` in the local `.env` and all EAS build profiles. The app sends its stable installation ID as `X-Device-Id` on backend requests. If the API cannot be reached, it shows a connection error and does not invent demo routines.

The app name is Helix, and `app.json` uses the approved yellow Helix icon from `assets/helix/icon-1024.png`. The release still needs hosted privacy/terms/support URLs and confirmation that the existing bundle ID and EAS project match the intended App Store Connect record. See [finaleditplan.md](../finaleditplan.md) for the full release gates.

## Working flow

1. Home loads saved routines from `GET /routines` under the stable `X-Device-Id` installation identity.
2. Import identifies the link, starts an idempotent backend job, and polls actual stages. Review and Edit save through the backend.
3. A newly accepted routine starts an automatic download to app-owned document storage. The local file is marked available only after the transfer and media validation succeed.
4. Routine detail shows exercise-specific video stills from the local file. Its Start Workout button opens the active-set screen directly. The old Choose Workout Type screen is not part of Expo; it remains only in the HTML reference.
5. The active set clock, rest countdown, offline milestone player, and workout completion are connected to the current session. Completed workouts are sent to `POST /workout-logs`; History reads backend logs and summary.

The web preview supports the backend import and review flow, but persistent offline video is available only in the iOS and Android app. Web shows that limitation instead of calling the native-only file-system API.

## Run and check syntax

```bash
npm install
npm run start
npx tsc --noEmit
```

The live backend/worker, offline playback on devices, final artwork/legal links, and store build must be verified before a production-ready claim. TypeScript checks alone do not verify those flows.

## Final checks and release values

Run `npm run test:logic` for editor, set logging and import request regression checks, and `npm run release:check` to list missing release values. See [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md) for exact config fields and the final iPhone test flow. Release checking intentionally fails while the agreed placeholders remain.
