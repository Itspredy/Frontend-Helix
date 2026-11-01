import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Alert, Image, Linking, Modal, Platform, Pressable, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Eyebrow, formatTime, Header, Screen, TextAction } from "@/components/ui";
import { colors, textStyles } from "@/theme";
import { useOnboarding } from "@/onboarding/state";
import { requestNotificationOptIn } from "@/lib/notifications";
import { ensureImportProcessingConsent, hasImportProcessingConsent, revokeImportProcessingConsent } from "@/lib/import-consent";
import { deleteInstallationData } from "@/lib/data-deletion";
import { useDataReset } from "@/lib/data-reset";
import { PRO_ENTITLEMENT, usePurchases } from "@/purchases/context";

function SettingRow({ title, value, onPress, destructive = false }: { title: string; value: string; onPress: () => void; destructive?: boolean }) { return <Pressable onPress={onPress} style={{ minHeight: 53, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: destructive ? colors.error : colors.ink, fontWeight: "800" }}>{title}</Text><Text style={{ color: destructive ? colors.error : colors.muted, fontWeight: "600" }}>{value} ›</Text></Pressable>; }
export default function SettingsScreen() {
  const router = useRouter();
  const { data, setPreferences } = useApp();
  const { answers, setNotifications, cycleReminder } = useOnboarding();
  const { customerInfo, manageSubscription, refresh, restore } = usePurchases();
  const [modal, setModal] = useState<"help" | "privacy" | null>(null);
  const [importConsent, setImportConsent] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const resetData = useDataReset();
  const settings = data.preferences;
  const pro = customerInfo?.entitlements.active[PRO_ENTITLEMENT];
  useEffect(() => { void hasImportProcessingConsent().then(setImportConsent).catch(() => setImportConsent(false)); }, []);
  const openConfigured = (url: string | undefined) => { if (url?.startsWith("https://") && !url.includes("[")) void Linking.openURL(url); else Alert.alert("Link unavailable", "This link needs to be configured before release."); };
  const toggleNotifications = async () => {
    if (answers.notifications) { setNotifications(false); return; }
    try {
      if (await requestNotificationOptIn()) setNotifications(true);
      else Alert.alert("Notifications are off", "Allow notifications in your device settings to use reminders.", [
        { text: "Cancel", style: "cancel" },
        { text: "Open settings", onPress: () => { void Linking.openSettings(); } },
      ]);
    } catch { Alert.alert("Notifications unavailable", "Please try again later."); }
  };
  const toggleImportConsent = async () => {
    try {
      if (importConsent) { await revokeImportProcessingConsent(); setImportConsent(false); }
      else setImportConsent(await ensureImportProcessingConsent());
    } catch { Alert.alert("Choice unavailable", "Please try again later."); }
  };
  const confirmDeletion = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await deleteInstallationData();
      resetData();
      router.replace("/onboarding");
    } catch {
      Alert.alert("Could not clear app data", "Please try again. The app will finish clearing this phone when you reopen it.");
    } finally { setDeleting(false); }
  };
  const requestDeletion = () => {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Are you sure?")) void confirmDeletion();
      return;
    }
    Alert.alert("Are you sure?", "", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => { void confirmDeletion(); } },
    ]);
  };
  const restoreAccess = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const active = await restore();
      Alert.alert("Restore complete", active ? "Helix Pro is active." : "No active Helix Pro purchase was found for this Apple account.");
    } catch { Alert.alert("Restore unavailable", "Check your connection and try again."); }
    finally { setRestoring(false); }
  };
  const manageAccess = async () => {
    try { await manageSubscription(); await refresh(); }
    catch { Alert.alert("Subscription management unavailable", "Please try again later."); }
  };
  return <Screen bottomNav><Header title="Settings" /><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Image source={require("../../assets/helix/icon-1024.png")} style={{ width: 34, height: 34, borderRadius: 7 }} /><Text style={textStyles.h1}>Settings</Text></View><Text style={[textStyles.muted, { marginTop: 10, marginBottom: 12 }]}>Choose how you train with Helix.</Text>
    <Eyebrow>Helix Pro</Eyebrow><View style={{ gap: 11 }}><SettingRow title="Subscription status" value={pro ? `Active · ${pro.productIdentifier}` : "Inactive"} onPress={() => { void refresh(); }} /><SettingRow title="Manage subscription" value="" onPress={() => { void manageAccess(); }} /><SettingRow title="Restore purchases" value={restoring ? "Restoring…" : ""} onPress={() => { void restoreAccess(); }} /></View>
    <Eyebrow>Workout preferences</Eyebrow><View style={{ gap: 11 }}><SettingRow title="Units" value={settings.units} onPress={() => setPreferences({ ...settings, units: settings.units === "kg" ? "lb" : "kg" })} /><SettingRow title="Default rest time" value={formatTime(settings.rest)} onPress={() => setPreferences({ ...settings, rest: settings.rest === 60 ? 90 : settings.rest === 90 ? 120 : 60 })} /><SettingRow title="Rest timer sound" value={settings.sound ? "On" : "Off"} onPress={() => setPreferences({ ...settings, sound: !settings.sound })} /></View>
    <Eyebrow>Notifications</Eyebrow><View style={{ gap: 11 }}><SettingRow title="Reminders" value={answers.notifications ? "On" : "Off"} onPress={() => { void toggleNotifications(); }} /><SettingRow title="Workout reminder time" value={answers.reminder} onPress={cycleReminder} /></View>
    <Text style={[textStyles.muted, { fontSize: 12, marginTop: 8 }]}>You can turn reminders off here. Purchases and Apple billing remain active if you clear data from this phone.</Text>
    <Eyebrow>Data processing</Eyebrow><SettingRow title="Workout analysis consent" value={importConsent ? "On" : "Off"} onPress={() => { void toggleImportConsent(); }} />
    <Text style={[textStyles.muted, { fontSize: 12, marginTop: 8 }]}>Turning this off stops future imports. It does not cancel an import already submitted or delete previously stored data.</Text>
    <Eyebrow>Your data</Eyebrow><SettingRow title="Delete your account" value={deleting ? "Erasing…" : ""} onPress={requestDeletion} destructive />
    <Eyebrow>Support</Eyebrow><View style={{ gap: 11 }}><SettingRow title="Import help" value="" onPress={() => setModal("help")} /><SettingRow title="Privacy & local data" value="" onPress={() => setModal("privacy")} /></View>
    <Eyebrow>Activity</Eyebrow><SettingRow title="Workout history" value="" onPress={() => router.push("/history")} />
    <Eyebrow>Legal</Eyebrow><View style={{ gap: 11 }}><SettingRow title="Privacy policy" value="" onPress={() => openConfigured(process.env.EXPO_PUBLIC_PRIVACY_URL)} /><SettingRow title="Terms of use" value="" onPress={() => openConfigured(process.env.EXPO_PUBLIC_TERMS_URL)} /><SettingRow title="Contact support" value="" onPress={() => openConfigured(process.env.EXPO_PUBLIC_SUPPORT_URL)} /></View>
    <Text style={[textStyles.muted, { fontSize: 11, marginTop: 20 }]}>Offline videos and slides are stored on this phone. Removing the app also removes those files.</Text>
    <Modal transparent visible={!!modal} animationType="fade" onRequestClose={() => setModal(null)}><Pressable onPress={() => setModal(null)} style={{ flex: 1, backgroundColor: "#20212099", justifyContent: "center", padding: 20 }}><View style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 17, backgroundColor: colors.canvas, padding: 20 }}><Text style={textStyles.h2}>{modal === "help" ? "Import help" : "Privacy & local data"}</Text><Text style={[textStyles.body, { marginTop: 12 }]}>{modal === "help" ? "Paste a public workout video or TikTok slideshow link. Review the exercises before saving. The video or all slideshow photos are then saved on this phone for offline viewing." : "Your installation ID identifies your routines on the backend. Workout preferences and offline media remain on this phone. Removing app data or changing phones can remove access to those local files and routines until account recovery is available."}</Text><TextAction title="Close" onPress={() => setModal(null)} /></View></Pressable></Modal>
  </Screen>;
}
