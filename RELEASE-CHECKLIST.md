# Release values to fill in

The Helix name and icon are configured locally. Legal links and the production RevenueCat public key still use deliberate placeholders. No Apple or Expo records were created by this branding change.

In `app.json`, the selected identity is:

- `expo.name`: `Helix`.
- `expo.slug`: `app-name-placeholder`, matching the existing EAS project `ca9fe09f-36d2-458c-8de8-ca9a07264fb6`. Its EAS display name and installed app name are Helix.
- `expo.scheme`: `helix`; retest links and iPhone share intake in a signed build.
- `expo.icon`, `expo.ios.icon`, `expo.android.icon`, and `expo.web.favicon`: `assets/helix/icon-1024.png`.
- `expo.ios.bundleIdentifier`: `com.kunal.workoutapp`; confirm it belongs to the intended Apple app.
- `expo.extra.eas.projectId`: the existing linked UUID; confirm its account ownership.

In `eas.json`, replace these in **development, preview and production**:

- `EXPO_PUBLIC_PRIVACY_URL`: public hosted privacy policy.
- `EXPO_PUBLIC_TERMS_URL`: public hosted terms.
- `EXPO_PUBLIC_SUPPORT_URL`: public hosted support page.

`eas.json` has no app-name or icon setting. Those values come from `app.json`. The preview and production profiles also need the real iOS RevenueCat public API key.

`EXPO_PUBLIC_API_URL` already points to `https://fitsaver-api-production.up.railway.app` in all three profiles. Keep it unless intentionally changing environments. Legal pages must describe the real app and data handling; replacing a URL does not verify their contents or availability.

For Apple submission, confirm the App Store Connect app, Apple team and signing credentials. If configuring unattended EAS submission, populate `submit.production.ios.ascAppId` and the matching `appleTeamId` and authentication setup. These are separate from the Expo project UUID. Never put passwords or signing secrets in these files.

Run `npm run release:check` after filling these values. It checks the local JSON configuration, icon file existence and URL format; it does not contact Apple or validate the hosted pages. The check deliberately fails while placeholders remain.

# One final device pass

Before sharing the build, check on an iPhone:

- Import a short supported video, review/edit it, and save the routine.
- Reject YouTube and videos over 90 seconds without entering analysis; retry after a metadata/network error.
- Wait for video download, relaunch in airplane mode, play and seek the saved video.
- Enter reps and weight, open the video and return, then complete a set once. Verify saved workout history and the units/volume shown.
- Test pause/resume, background/foreground, rest completion, and save failure followed by retry.
- Open privacy, terms and support links.

Syntax/type checks, logic tests and JavaScript export cannot establish native signing, TestFlight availability or offline playback on a physical iPhone. Build/sign and Apple upload remain pending release values and your device testing.
