# Helix RevenueCat setup (iOS first)

The complete Expo implementation is in `src/purchases/context.tsx`, `src/onboarding/revenuecat-paywall.tsx`, `src/onboarding/state.tsx`, and `src/app/_layout.tsx`. Step 15 uses RevenueCat's current offering; access is determined only by the active `rexy_pro` entitlement.

## 1. SDK and development build

From `D:\Fitsaver\Frontend`:

```powershell
npx expo install react-native-purchases react-native-purchases-ui --npm
npx expo install expo-dev-client --npm
npx eas-cli build --platform ios --profile development
npx expo start --dev-client
```

The two RevenueCat packages are installed at 10.15.0. A fresh native build is required after adding them. Expo Go can preview mocked purchase behavior, but it cannot prove native billing or Restore.

This project's debug builds use the supplied RevenueCat Test Store public key. The app's release code reads `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY`. Set that to the **iOS app-specific public SDK key** from RevenueCat Project Settings > API keys for preview, TestFlight, and production. Replace `[REVENUECAT_IOS_PUBLIC_KEY]` in both `preview` and `production` profiles of `eas.json`. Never use a `test_` key there: RevenueCat intentionally rejects Test Store keys in release builds. Run `npm run release:check` before a release; it also reports the other existing identity and legal placeholders.

## 2. RevenueCat product catalog

The RevenueCat project is named **Helix**. The entitlement display name is **Helix Pro**, while its technical identifier remains `rexy_pro` for compatibility with the app. The inactive [onboarding paywall draft](https://app.revenuecat.com/projects/fb799e26/paywalls/wf3b0158b57ee64d2f/builder) is named **Helix Pro Onboarding** and has Helix Pro copy and the Helix icon. Its Test Store has products `lifetime`, `yearly`, and `weekly`, and a `default` offering with the matching Lifetime, Annual, and Weekly packages. The paywall uses localized product price variables and includes Restore, but its Terms and Privacy buttons still point to RevenueCat's pages. It must remain unpublished until Helix's hosted legal URLs are set and the final copy is reviewed. The remaining setup is:

1. Confirm all three Test Store products remain attached to `rexy_pro` and the current `default` offering. The app checks both package type and product identifier; it shows an error if one is missing.
2. Replace both legal URLs in the paywall draft with Helix's hosted Terms and Privacy pages, verify the Weekly/Yearly/Lifetime product bindings and introductory-offer wording, then publish the paywall. A new user's close/back action returns to onboarding step 13; a returning user without access stays at the paywall.
3. Connect the Apple app whose bundle ID is currently `com.kunal.workoutapp`. Create the matching Apple products: non-consumable `lifetime`, auto-renewable `yearly`, and auto-renewable `weekly`. Attach them to the same entitlement and offering packages for the Apple store. Configure the 7-day introductory free trial **only on yearly** in App Store Connect. Do not promise the trial unconditionally: eligibility and actual price come from StoreKit/RevenueCat.

The dashboard must have real Apple products and the iOS SDK key before a TestFlight or production build can make purchases. These dashboard and App Store Connect actions are separate from this repository change.

## 3. Access and purchase flow

- Startup configures Purchases once, gets `CustomerInfo`, and watches customer-info updates. It refreshes when the app returns to the foreground.
- The root navigator blocks every non-onboarding route until `customerInfo.entitlements.active.rexy_pro` is present. A saved onboarding-complete flag alone never grants access.
- A new customer without access starts or resumes onboarding, sees the fitness profile at step 13, the completion screen at step 14, and the RevenueCat paywall at step 15. A customer who previously completed onboarding goes directly to the paywall when access is inactive or expires. Existing answers remain saved.
- Purchase and Restore callbacks re-fetch `CustomerInfo`. Only an active `rexy_pro` entitlement finishes onboarding and opens the app. Cancellation, errors, or dismissal never unlock it.
- Settings shows the active product and offers subscription management and Restore. Customer Center opens when configured and supported by the RevenueCat plan; otherwise the management link opens Apple's subscriptions page. Clearing local app data does not cancel billing.

The gate is in the Expo client. Backend endpoints do **not** verify RevenueCat entitlements in this phase.

## 4. Device acceptance checks

On a signed iPhone build, verify: all three localized products appear; the yearly trial appears only for eligible accounts; weekly, yearly, and lifetime purchases each activate `rexy_pro`; Restore reactivates it; closing the paywall returns a new user to step 13 but keeps an inactive returning user at the paywall; relaunch and expired access route returning users directly to the paywall and lock every app route; and Settings management works. Inspect the matching customer in RevenueCat after each transaction. TypeScript checks alone do not establish these results.

References: [Expo SDK installation](https://www.revenuecat.com/docs/getting-started/installation/expo), [Paywalls](https://www.revenuecat.com/docs/tools/paywalls), [Test Store](https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store), [Customer Center](https://www.revenuecat.com/docs/tools/customer-center/customer-center-react-native).
