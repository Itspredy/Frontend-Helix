# Helix: internal TestFlight checklist

Use this checklist for the iOS app in `Frontend` before asking internal testers to install it. It is for **internal TestFlight testing**, not public App Store release. Status reflects the local project inspection on 2 November 2026; Apple, Expo, RevenueCat, and the hosted services still need live confirmation.

## Fix before building a usable TestFlight version

- [ ] Replace `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` in `eas.json` **`build.production.env`** with the Helix iOS app's public RevenueCat SDK key. Replace it in `build.preview.env` too if that profile will be used for native purchase testing. Both currently contain `[REVENUECAT_IOS_PUBLIC_KEY]`. A TestFlight build uses release code, which refuses a missing, placeholder, or `test_` key; without the iOS key, the paywall cannot load and the app cannot unlock.
- [ ] Publish Helix Privacy, Terms, and Support pages at working HTTPS URLs. Replace `[PRIVACY_URL]`, `[TERMS_URL]`, and `[SUPPORT_URL]` in the EAS build profile used for TestFlight; update the other profiles before using them. The URLs currently remain placeholders. Open each page and confirm it describes this app and can be reached on an iPhone.
- [ ] In RevenueCat, connect the **Apple** app for bundle ID `com.kunal.workoutapp`, and verify that the public SDK key above belongs to that app. The existing RevenueCat Test Store setup and debug `test_` key do not establish Apple purchase readiness.
- [ ] In App Store Connect, create or verify the Apple products with the identifiers the app requires: non-consumable `lifetime`, auto-renewable subscription `yearly`, and auto-renewable subscription `weekly`. Confirm the subscription group, prices, availability, required product information, and the intended introductory offer. The project plan calls for a 7-day trial on `yearly` only; verify the actual Apple configuration and eligibility before presenting that promise to testers.
- [ ] In RevenueCat, attach all three **Apple** products to the `rexy_pro` entitlement and the current offering as Lifetime, Annual, and Weekly packages. The app rejects the offering if any expected package or product identifier is missing.
- [ ] Finish the Helix Pro onboarding paywall in RevenueCat: review product bindings, prices and trial wording, replace its Terms and Privacy buttons that were documented as pointing to RevenueCat pages, and publish the intended paywall. Confirm the current offering serves that paywall to the Apple app. Dashboard status has not been checked live.
- [ ] Confirm the Apple Developer account and App Store Connect app belong to the intended team and use `com.kunal.workoutapp`; confirm the linked EAS project ID in `app.json` is the intended Expo project. Configure or verify iOS distribution signing and EAS submission credentials. Resolve any account agreement or export compliance prompt Apple presents.
- [ ] Decide which exact source snapshot is going into the build. `Frontend` had many uncommitted and untracked changes at inspection, so record a commit or otherwise record the exact source revision and EAS build ID before distributing it.
- [ ] Confirm the configured backend URL, `https://fitsaver-api-production.up.railway.app`, points to the intended test environment and that import/analysis and data deletion endpoints are available for the test accounts. Backend availability was not verified by the local checks.

## Check once before upload

- [ ] From `D:\Fitsaver\Frontend`, run `npm run release:check` after filling the release values. On 2 November it **failed** on the legal URL and RevenueCat key placeholders. It checks local configuration only.
- [ ] Run `npx tsc --noEmit` on the final source snapshot. This passed at the last inspection, but it does not verify native purchases or an iPhone build.
- [ ] Create an iOS **store-distribution** build with the configured profile, for example `npx eas-cli build --platform ios --profile production`. The existing `development` and `preview` profiles use `distribution: internal`; they are not the profile to use for an App Store Connect/TestFlight upload.
- [ ] Check the EAS build result and its build ID. Submit that specific successful build to App Store Connect, for example `npx eas-cli submit --platform ios --profile production --id <BUILD_ID>`. Do not treat an upload command starting as proof that Apple processed the build.

## Make the build available to internal testers

- [ ] In App Store Connect, wait for the uploaded build to finish processing and resolve any build-level compliance questions. Confirm it appears under the correct app and version/build number.
- [ ] Create or choose an **Internal Testing** group, add the processed build, and add the intended testers. Internal testers must be App Store Connect users with access to the app; someone outside the team needs the separate external testing path.
- [ ] Add concise **What to Test** notes covering onboarding, all three purchase options, Restore, and the core workout flow. Confirm an intended tester can accept the invitation and install the exact build through TestFlight.

## First internal iPhone test pass

- [ ] On a fresh install, confirm the Apple offering loads with localized Weekly, Yearly, and Lifetime prices and correct trial eligibility. Test a purchase, cancellation, and Restore; inspect the matching RevenueCat customer and confirm `rexy_pro` activates only after a successful transaction.
- [ ] Test an unpaid relaunch, closing the paywall, purchase on another device followed by Restore, and access after a subscription expires or is refunded. A new user may return to the fitness profile, but a returning user with inactive access must go directly to the paywall and remain there on dismissal; no app screen should open without `rexy_pro`. Test Settings subscription management.
- [ ] Test the main path: import a supported video, review/edit and save the routine, play downloaded media offline, log a set, complete a workout, and check saved history. Also test a failed network request and retry.
- [ ] Open Privacy, Terms, and Support links from the app and paywall. Test local data deletion and confirm the backend deletion behavior and user-facing message match what actually happens.
- [ ] Record any errors with the TestFlight version/build number, device and iOS version, steps to reproduce, and a screenshot or screen recording if useful.

## References

- [Apple: TestFlight overview](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- [Apple: add internal testers and builds](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers)
- [Apple: configure in-app purchases](https://developer.apple.com/help/app-store-connect/configure-in-app-purchase-settings/overview-for-configuring-in-app-purchases/)
- [Expo: build for iOS and TestFlight](https://docs.expo.dev/tutorial/eas/ios-production-build/)
- [Expo: iOS EAS submission](https://docs.expo.dev/submit/ios/)
- Project-specific details: `REVENUECAT-SETUP.md` and `RELEASE-CHECKLIST.md`.
