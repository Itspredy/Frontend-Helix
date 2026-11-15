# Helix: internal TestFlight checklist

Use this checklist for the iOS app in `D:\Fitsaver\Main\Frontend` before asking internal testers to install it. It covers internal TestFlight testing, not public App Store release. Local values and checks were reviewed on 14 November 2026; Apple, Expo, RevenueCat, hosted pages, and signed-device behavior still need live confirmation.

## Fix before building a usable TestFlight version

- [x] An iOS RevenueCat public SDK key is present in `eas.json` **`build.preview.env`** and **`build.production.env`**. This is local configuration evidence only; verify its Apple app association in RevenueCat below.
- [ ] Helix Privacy, Terms, and Support HTTPS URLs are configured in every EAS build profile. Open each page and confirm it describes this app and can be reached from a signed iPhone build; live availability and content have not been verified.
- [ ] In RevenueCat, connect the **Apple** app for bundle ID `com.kunal.workoutapp`, and verify that the public SDK key above belongs to that app. The existing RevenueCat Test Store setup and debug `test_` key do not establish Apple purchase readiness.
- [ ] In App Store Connect, create or verify the Apple products with the identifiers the app requires: non-consumable `lifetime`, auto-renewable subscription `yearly`, and auto-renewable subscription `weekly`. Confirm the subscription group, prices, availability, required product information, and the intended introductory offer. The project plan calls for a 7-day trial on `yearly` only; verify the actual Apple configuration and eligibility before presenting that promise to testers.
- [ ] In RevenueCat, attach all three **Apple** products to the `rexy_pro` entitlement and the current offering as Lifetime, Annual, and Weekly packages. The app rejects the offering if any expected package or product identifier is missing.
- [ ] Verify the Helix Pro onboarding paywall in RevenueCat: product bindings, prices and trial wording, Helix Terms and Privacy links, publication status, and availability to the Apple app. Earlier documentation described a draft with RevenueCat legal links; current dashboard status has not been checked live.
- [ ] Confirm the Apple Developer account and App Store Connect app belong to the intended team and use `com.kunal.workoutapp`; confirm the linked EAS project ID in `app.json` is the intended Expo project. Configure or verify iOS distribution signing and EAS submission credentials. Resolve any account agreement or export compliance prompt Apple presents.
- [ ] Decide which exact source snapshot is going into the build. On 14 November, `bun.lock`, `eas.json`, and `package.json` were modified; record the exact source revision and EAS build ID before distributing it.
- [ ] Confirm the configured backend URL, `https://fitsaver-api-production.up.railway.app`, points to the intended test environment and that import/analysis and data deletion endpoints are available for the test accounts. Backend availability was not verified by the local checks.

## Check once before upload

- [x] From `D:\Fitsaver\Main\Frontend`, `npm run release:check` passed on 14 November. It checks local configuration only; rerun on the final build snapshot.
- [x] `npx tsc --noEmit` passed on 14 November. Rerun on the final build snapshot; this does not verify native purchases or an iPhone build.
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
