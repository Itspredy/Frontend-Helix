import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import { AppState, Linking, Platform } from "react-native";
import Purchases, { LOG_LEVEL } from "react-native-purchases";
import type { CustomerInfo, PurchasesOffering } from "react-native-purchases";
import RevenueCatUI from "react-native-purchases-ui";

export const PRO_ENTITLEMENT = "rexy_pro";
const TEST_API_KEY = "test_DimsIqnPDeAPukyEAJAhmhaTvIs";
const IOS_API_KEY = process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY?.trim() ?? "";
const APPLE_SUBSCRIPTIONS_URL = "https://apps.apple.com/account/subscriptions";

type AccessStatus = "checking" | "active" | "inactive" | "error";
type PurchasesContextValue = {
  status: AccessStatus;
  customerInfo: CustomerInfo | null;
  offering: PurchasesOffering | null;
  offeringError: string | null;
  refresh: () => Promise<boolean>;
  loadOffering: () => Promise<void>;
  restore: () => Promise<boolean>;
  manageSubscription: () => Promise<void>;
};

const PurchasesContext = createContext<PurchasesContextValue | null>(null);
let configured = false;

function hasPro(info: CustomerInfo) {
  return Boolean(info.entitlements.active[PRO_ENTITLEMENT]);
}

function getApiKey() {
  if (Platform.OS !== "ios") return null;
  if (__DEV__) return TEST_API_KEY;
  if (!IOS_API_KEY || IOS_API_KEY.startsWith("test_") || IOS_API_KEY.includes("[")) return null;
  return IOS_API_KEY;
}

export function PurchasesProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AccessStatus>("checking");
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [offeringError, setOfferingError] = useState<string | null>(null);

  const applyCustomerInfo = useCallback((info: CustomerInfo) => {
    setCustomerInfo(info);
    setStatus(hasPro(info) ? "active" : "inactive");
    return hasPro(info);
  }, []);

  const refresh = useCallback(async () => {
    if (!configured) { setStatus("error"); return false; }
    try {
      await Purchases.invalidateCustomerInfoCache();
      return applyCustomerInfo(await Purchases.getCustomerInfo());
    } catch {
      setStatus("error");
      return false;
    }
  }, [applyCustomerInfo]);

  const loadOffering = useCallback(async () => {
    if (!configured) { setOfferingError("Purchases are not configured for this build."); return; }
    setOfferingError(null);
    try {
      const current = (await Purchases.getOfferings()).current;
      if (!current || current.lifetime?.product.identifier !== "lifetime" || current.annual?.product.identifier !== "yearly" || current.weekly?.product.identifier !== "weekly") {
        setOffering(null);
        setOfferingError("The lifetime, yearly, and weekly offers are not configured yet. Please try again later.");
        return;
      }
      setOffering(current);
    } catch {
      setOffering(null);
      setOfferingError("Could not load purchase options. Check your connection and retry.");
    }
  }, []);

  const restore = useCallback(async () => {
    if (!configured) throw new Error("Purchases are not configured for this build.");
    const info = await Purchases.restorePurchases();
    return applyCustomerInfo(info);
  }, [applyCustomerInfo]);

  const manageSubscription = useCallback(async () => {
    if (!configured) throw new Error("Purchases are not configured for this build.");
    try {
      await RevenueCatUI.presentCustomerCenter();
      await refresh();
    } catch {
      await Linking.openURL(customerInfo?.managementURL ?? APPLE_SUBSCRIPTIONS_URL);
    }
  }, [customerInfo?.managementURL, refresh]);

  useEffect(() => {
    const key = getApiKey();
    if (!key) { setStatus("error"); return; }
    try {
      if (!configured) {
        Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
        Purchases.configure({ apiKey: key });
        configured = true;
      }
    } catch { setStatus("error"); return; }
    const listener = (info: CustomerInfo) => { applyCustomerInfo(info); };
    Purchases.addCustomerInfoUpdateListener(listener);
    void refresh();
    const appState = AppState.addEventListener("change", next => {
      if (next === "active") void refresh();
    });
    return () => {
      appState.remove();
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [applyCustomerInfo, refresh]);

  return <PurchasesContext.Provider value={{ status, customerInfo, offering, offeringError, refresh, loadOffering, restore, manageSubscription }}>
    {children}
  </PurchasesContext.Provider>;
}

export function usePurchases() {
  const value = useContext(PurchasesContext);
  if (!value) throw new Error("PurchasesProvider is missing");
  return value;
}
