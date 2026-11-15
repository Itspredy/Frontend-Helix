# Helix iOS release checklist

**Updated:** 15 November 2026 (Asia/Kolkata). **Status:** App Store readiness not verified. This checklist covers `D:\Fitsaver\Main\Frontend`. Local configuration and TypeScript checks passed on 14 November; hosted pages, dashboard setup, a signed build, and device flows still need evidence.

The Helix name and icon are configured locally. The privacy, terms, and support URLs are set in all EAS build profiles, and an iOS RevenueCat public SDK key is set in preview and production. These values have not been verified against the hosted pages or Apple/RevenueCat dashboards.

In `app.json`, the selected identity is:

- `expo.name`: `Helix`.
- `expo.slug`: `app-name-placeholder`, matching the existing EAS project `ca9fe09f-36d2-458c-8de8-ca9a07264fb6`. Its EAS display name and installed app name are Helix.
- `expo.scheme`: `helix`; retest links and iPhone share intake in a signed build.
- `expo.icon`, `expo.ios.icon`, `expo.android.icon`, and `expo.web.favicon`: `assets/helix/icon-1024.png`.
- `expo.ios.bundleIdentifier`: `com.kunal.workoutapp`; confirm it belongs to the intended Apple app.
- `expo.extra.eas.projectId`: the existing linked UUID; confirm its account ownership.

In `eas.json`, these URLs are configured in **development, preview and production** and still need live content and device verification:

- `EXPO_PUBLIC_PRIVACY_URL`: public hosted privacy policy.
- `EXPO_PUBLIC_TERMS_URL`: public hosted terms.
- `EXPO_PUBLIC_SUPPORT_URL`: public hosted support page.

`eas.json` has no app-name or icon setting. Those values come from `app.json`. Confirm that the configured preview and production iOS RevenueCat public SDK key belongs to the intended Apple app.

`EXPO_PUBLIC_API_URL` already points to `https://fitsaver-api-production.up.railway.app` in all three profiles. Keep it unless intentionally changing environments. Legal pages must describe the real app and data handling; replacing a URL does not verify their contents or availability.

For Apple submission, confirm the App Store Connect app, Apple team and signing credentials. If configuring unattended EAS submission, populate `submit.production.ios.ascAppId` and the matching `appleTeamId` and authentication setup. These are separate from the Expo project UUID. Never put passwords or signing secrets in these files.

`npm run release:check` passed on 14 November 2026. It checks the local JSON configuration, icon file existence and URL format; it does not contact Apple or validate the hosted pages. Run it again on the exact source snapshot selected for the build.

## Remaining release gates

- [ ] Open the privacy, terms, and support URLs and confirm their final Helix content and availability from a signed iPhone build.
- [ ] Verify the Apple app, product IDs (`weekly`, `yearly`, `lifetime`), RevenueCat offering and `rexy_pro` entitlement, published paywall, prices, and trial eligibility in their dashboards.
- [ ] Confirm Apple team, bundle ID, EAS project, signing, App Store Connect metadata, App Privacy answers, screenshots, and reviewer information.
- [ ] Record the exact source revision and successful store-distribution build ID; submit it and confirm App Store Connect processing.
- [ ] Complete the signed iPhone purchase, Restore, access, import, offline media, workout, deletion, and legal-link pass below.

# One final device pass

Before sharing the build, check on an iPhone:

- Import a short supported video, review/edit it, and save the routine.
- Reject YouTube and videos over 90 seconds without entering analysis; retry after a metadata/network error.
- Wait for video download, relaunch in airplane mode, play and seek the saved video.
- Enter reps and weight, open the video and return, then complete a set once. Verify saved workout history and the units/volume shown.
- Test pause/resume, background/foreground, rest completion, and save failure followed by retry.
- Open privacy, terms and support links.

Syntax/type checks, logic tests and JavaScript export cannot establish native signing, TestFlight availability or offline playback on a physical iPhone. Build/sign and Apple upload remain pending release values and your device testing.
