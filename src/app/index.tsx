import { useEffect, useState } from "react";
import { Redirect } from "expo-router";
import { View } from "react-native";
import Home from "@/screens/home";
import { useOnboarding } from "@/onboarding/state";
import { usePurchases } from "@/purchases/context";
import { getPendingInstagramShare } from "@/lib/incoming-share";

export default function Index() {
  const { loaded, completed } = useOnboarding();
  const { status } = usePurchases();
  const [hasPendingShare, setHasPendingShare] = useState<boolean | null>(null);
  useEffect(() => {
    if (!loaded || !completed) return;
    let active = true;
    getPendingInstagramShare().then(url => { if (active) setHasPendingShare(!!url); }).catch(() => { if (active) setHasPendingShare(false); });
    return () => { active = false; };
  }, [loaded, completed]);
  if (!loaded || status === "checking" || (completed && status === "active" && hasPendingShare === null)) return <View style={{ flex: 1 }} />;
  if (!completed || status !== "active") return <Redirect href="/onboarding" />;
  return hasPendingShare ? <Redirect href="/analyzing?incoming=pending" /> : <Home />;
}
