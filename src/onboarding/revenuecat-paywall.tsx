import { useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Image, Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import RevenueCatUI from "react-native-purchases-ui";
import { usePurchases } from "@/purchases/context";
import { useOnboarding } from "./state";

export default function RevenueCatOnboardingPaywall() {
  const router = useRouter();
  const { completed, finish, returnToPaywall } = useOnboarding();
  const { status, offering, offeringError, loadOffering, refresh, restore, manageSubscription } = usePurchases();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const unlocked = useRef(false);
  const processing = useRef(false);

  useEffect(() => { void loadOffering(); }, [loadOffering]);
  useEffect(() => {
    if (status !== "active" || unlocked.current) return;
    unlocked.current = true;
    finish();
    router.replace("/");
  }, [status, finish, router]);
  useEffect(() => {
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!unlocked.current && !completed) returnToPaywall();
      return true;
    });
    return () => back.remove();
  }, [completed, returnToPaywall]);

  const confirmAccess = async () => {
    setBusy(true);
    try {
      if (await refresh()) {
        unlocked.current = true;
        finish();
        router.replace("/");
      } else setNotice("No active Helix Pro access was found. You can retry or restore a purchase.");
    } finally { processing.current = false; setBusy(false); }
  };
  const restoreAccess = async () => {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      if (!(await restore())) setNotice("No active Helix Pro purchase was found for this Apple account.");
    } catch {
      setNotice("Restore could not finish. Check your connection and try again.");
    } finally { setBusy(false); }
  };
  const manage = async () => {
    try { await manageSubscription(); }
    catch { Alert.alert("Subscription management unavailable", "Please try again later."); }
  };

  return <View style={{ flex: 1, backgroundColor: "#f5f1ea" }}>
    <View style={{ height: 58, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      {completed ? <View /> : <Pressable accessibilityRole="button" onPress={returnToPaywall}><Text style={{ color: "#090a09", fontSize: 16, fontWeight: "700" }}>Back to profile</Text></Pressable>}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}><Image source={require("../../assets/helix/icon-1024.png")} style={{ width: 25, height: 25, borderRadius: 5 }} /><Text style={{ color: "#090a09", fontSize: 14, fontWeight: "700" }}>Helix Pro</Text></View>
    </View>
    {offering ? <RevenueCatUI.Paywall
      style={{ flex: 1 }}
      options={{ offering }}
      onPurchaseStarted={() => { processing.current = true; setNotice(""); }}
      onPurchaseCompleted={() => { void confirmAccess(); }}
      onRestoreStarted={() => { processing.current = true; setNotice(""); }}
      onRestoreCompleted={() => { void confirmAccess(); }}
      onPurchaseError={() => { processing.current = false; setNotice("Purchase could not finish. Please try again."); }}
      onRestoreError={() => { processing.current = false; setNotice("Restore could not finish. Please try again."); }}
      onPurchaseCancelled={() => { processing.current = false; setNotice("Purchase cancelled. Choose an option when you're ready."); }}
      onDismiss={() => { if (!completed && !unlocked.current && !processing.current) returnToPaywall(); }}
    /> : <View style={{ flex: 1, padding: 28, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 22, fontWeight: "800", textAlign: "center", color: "#090a09" }}>{offeringError ?? "Loading purchase options…"}</Text>
      <Pressable accessibilityRole="button" onPress={() => { void loadOffering(); }} style={{ marginTop: 20, padding: 14 }}><Text style={{ fontWeight: "700", color: "#090a09" }}>Retry</Text></Pressable>
    </View>}
    {!!notice && <Text accessibilityRole="alert" style={{ color: "#8b2525", textAlign: "center", paddingHorizontal: 20, paddingVertical: 6 }}>{notice}</Text>}
    <View style={{ paddingHorizontal: 18, paddingVertical: 12, flexDirection: "row", justifyContent: "space-between" }}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => { void restoreAccess(); }}><Text style={{ color: "#090a09", fontWeight: "700" }}>{busy ? "Checking…" : "Restore purchases"}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => { void manage(); }}><Text style={{ color: "#090a09", fontWeight: "700" }}>Manage subscription</Text></Pressable>
    </View>
  </View>;
}
