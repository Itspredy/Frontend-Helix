import { Redirect, Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, Text, View } from "react-native";
import { useEffect, useRef, useState } from "react";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { AppProvider, useApp } from "@/state/app";
import { colors } from "@/theme";
import { OnboardingProvider, useOnboarding } from "@/onboarding/state";
import { PurchasesProvider, usePurchases } from "@/purchases/context";
import { finishDataDeletion, hasPendingDataDeletion } from "@/lib/data-deletion";
import { DataResetContext } from "@/lib/data-reset";

function Navigator() {
  const { hydrated } = useApp();
  const { loaded, completed, step, goTo, returnToPaywall } = useOnboarding();
  const { status } = usePurchases();
  const checkedInitialAccess = useRef(false);
  const pathname = usePathname();
  const onboarding = pathname === "/onboarding";
  useEffect(() => {
    if (!loaded || status === "checking") return;
    if (completed) {
      if (status !== "active" && step !== 15) goTo(15);
      return;
    }
    if (!checkedInitialAccess.current) {
      checkedInitialAccess.current = true;
      if (status !== "active" && step > 13) returnToPaywall();
    }
  }, [loaded, status, completed, step, goTo, returnToPaywall]);
  if (!hydrated || !loaded || status === "checking") return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;
  if (completed && status !== "active" && step !== 15 && onboarding) return <View style={{ flex: 1, backgroundColor: colors.canvas }} />;
  if ((!completed || status !== "active") && !onboarding) return <Redirect href="/onboarding" />;
  return <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={onboarding ? [] : ["top"]}><StatusBar style="dark" /><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas }, animation: "none" }} /></SafeAreaView>;
}
export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [generation, setGeneration] = useState(0);
  const recover = async () => {
    setError(false);
    try {
      if (await hasPendingDataDeletion()) await finishDataDeletion();
      setReady(true);
    } catch { setError(true); }
  };
  useEffect(() => {
    void hasPendingDataDeletion().then(pending => pending ? finishDataDeletion() : undefined)
      .then(() => setReady(true)).catch(() => setError(true));
  }, []);
  return <GestureHandlerRootView style={{ flex: 1 }}><KeyboardProvider><SafeAreaProvider>
    {!ready ? <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.canvas, padding: 24 }}>
      {error && <><Text style={{ color: colors.ink, textAlign: "center", marginBottom: 16 }}>Clearing data from this phone needs to finish. Please retry.</Text><Pressable onPress={() => { void recover(); }}><Text style={{ color: colors.ink, fontWeight: "800" }}>Retry clearing data</Text></Pressable></>}
    </View> : <DataResetContext.Provider value={() => setGeneration(value => value + 1)}><AppProvider key={generation}><OnboardingProvider><PurchasesProvider><Navigator /></PurchasesProvider></OnboardingProvider></AppProvider></DataResetContext.Provider>}
  </SafeAreaProvider></KeyboardProvider></GestureHandlerRootView>;
}
