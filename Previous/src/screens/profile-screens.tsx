import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { Host, Switch } from "@expo/ui";
import { colors, type } from "@/theme";
import { getProfileSummary, getWorkoutLogs } from "@/services/api";
import { errorMessage, useWorkoutApp } from "@/state/workout-app-state";
import type { ProfileSummary, WorkoutLog } from "@/types/workout";
import { AppButton, avatarArt, Brand, EmptyCard, ErrorCard, Field, Frame, Header, Icon, MenuRow, TabBar } from "@/components/design";

function timeZone() { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }
export function ProfileScreen() {
  const { preferences, setPreferences } = useWorkoutApp();
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => { setLoading(true); setError(null);
    try { setSummary(await getProfileSummary(timeZone())); } catch (value) { setError(errorMessage(value)); } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));
  return <Frame footer={<TabBar active="profile" />}>
    <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={[type.section, { flex: 1 }]}>My Profile</Text>
      <Pressable onPress={() => router.push("/settings")} accessibilityRole="button" accessibilityLabel="Settings"><Icon name="gearshape" /></Pressable>
    </View>
    <View style={{ alignItems: "center", gap: 7 }}>
      {preferences.avatar === "athlete" ? <Image source={avatarArt} contentFit="cover" style={{ width: 94, height: 94, borderRadius: 47, borderWidth: 2, borderColor: colors.white }} /> :
        <View style={{ width: 94, height: 94, borderRadius: 47, borderWidth: 2, borderColor: colors.lime, backgroundColor: colors.panel,
          alignItems: "center", justifyContent: "center" }}><Text style={{ color: colors.lime, fontWeight: "800", fontSize: 35 }}>{preferences.displayName[0]?.toUpperCase() ?? "A"}</Text></View>}
      <Text style={type.section}>{preferences.displayName}</Text>
      <Pressable onPress={() => router.push("/edit-profile")}><Text style={{ color: colors.lime }}>Edit profile</Text></Pressable>
    </View>
    {loading && !summary ? <ActivityIndicator color={colors.lime} /> : null}
    {error ? <ErrorCard message={error} onRetry={() => void refresh()} /> : null}
    <View style={{ flexDirection: "row", gap: 5 }}>
      {[{ value: summary?.routineCount ?? "—", label: "Routines" }, { value: summary?.workoutCount ?? "—", label: "Workouts" }, { value: summary?.currentStreak ?? "—", label: "Day Streak" }].map(item =>
        <View key={item.label} style={{ flex: 1, backgroundColor: colors.panel, borderRadius: 9, borderWidth: 1, borderColor: colors.line,
          minHeight: 66, alignItems: "center", justifyContent: "center", gap: 3 }}>
          <Text style={{ color: colors.white, fontWeight: "800", fontSize: 21 }}>{item.value}</Text><Text style={type.caption}>{item.label}</Text>
        </View>)}
    </View>
    <View style={{ borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
      <MenuRow title="Saved Workouts" icon="bookmark" onPress={() => router.push({ pathname: "/catalog/[group]", params: { group: "All" } })} />
      <MenuRow title="My Statistics" icon="chart.bar" onPress={() => router.push("/statistics")} />
      <MenuRow title="Workout History" icon="clock.arrow.circlepath" onPress={() => router.push("/history")} />
      <MenuRow title="Settings" icon="gearshape" onPress={() => router.push("/settings")} />
      <MenuRow title="Help & Support" icon="questionmark.circle" onPress={() => router.push("/help")} />
    </View>
    <Pressable onPress={() => router.push({ pathname: "/coming-soon", params: { feature: "Share from other apps" } })}
      style={{ borderRadius: 12, borderWidth: 1, borderColor: colors.lime, padding: 15, backgroundColor: colors.panel, flexDirection: "row", gap: 12 }}>
      <Icon name="square.and.arrow.up" color={colors.lime} />
      <View><Text style={{ color: colors.lime, fontWeight: "800" }}>Share extension</Text><Text style={type.caption}>Save a reel directly from social apps</Text></View>
    </Pressable>
  </Frame>;
}
export function EditProfileScreen() {
  const { preferences, setPreferences } = useWorkoutApp();
  const [name, setName] = useState(preferences.displayName);
  return <Frame><Header title="Edit Profile" />
    <Field label="Display name" value={name} onChangeText={setName} placeholder="Your name" />
    <Text style={type.caption}>Avatar</Text>
    <View style={{ flexDirection: "row", gap: 10 }}>
      {(["athlete", "initials"] as const).map(value => <Pressable key={value} onPress={() => setPreferences({ ...preferences, avatar: value })}
        style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: preferences.avatar === value ? colors.lime : colors.line }}>
        <Text style={{ color: colors.white }}>{value === "athlete" ? "Athlete photo" : "My initials"}</Text>
      </Pressable>)}
    </View><AppButton title="Save Profile" onPress={() => { const trimmed = name.trim(); if (!trimmed) return; setPreferences({ ...preferences, displayName: trimmed }); router.back(); }} />
  </Frame>;
}
export function SettingsScreen() {
  const { preferences, setPreferences } = useWorkoutApp();
  const set = (patch: Partial<typeof preferences>) => setPreferences({ ...preferences, ...patch });
  return <Frame><Header title="Settings" />
    <Text style={type.caption}>APP PREFERENCES</Text>
    <View style={{ borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
      <MenuRow title="App Theme" icon="moon" subtitle={preferences.theme === "dark" ? "Dark" : "System chrome"} onPress={() => set({ theme: preferences.theme === "dark" ? "system" : "dark" })} />
      <MenuRow title="Units" icon="ruler" subtitle={preferences.units === "kg" ? "kg, cm" : "lb, in"} onPress={() => set({ units: preferences.units === "kg" ? "lb" : "kg" })} />
      {[{ key: "timerSound" as const, label: "Rest Timer Sound", icon: "speaker.wave.2" as const }, { key: "haptics" as const, label: "Haptics", icon: "hand.tap" as const }].map(item =>
        <View key={item.key} style={{ minHeight: 56, backgroundColor: colors.panel, borderBottomColor: colors.line, borderBottomWidth: 1,
          flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 13 }}>
          <Icon name={item.icon} size={20} /><Text style={{ ...type.body, flex: 1 }}>{item.label}</Text>
          <Host colorScheme="dark" seedColor={colors.lime} matchContents><Switch value={preferences[item.key]} onValueChange={value => set({ [item.key]: value })} label={item.label} /></Host>
        </View>)}
    </View>
    <Text style={type.caption}>ACCOUNT & SUPPORT</Text>
    <View style={{ borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: colors.line }}>
      <MenuRow title="Edit Profile" icon="person" onPress={() => router.push("/edit-profile")} />
      <MenuRow title="Data & Privacy" icon="lock.shield" onPress={() => router.push("/privacy")} />
      <MenuRow title="Help & Support" icon="questionmark.circle" onPress={() => router.push("/help")} />
      <MenuRow title="About Workout Library" icon="info.circle" onPress={() => router.push("/about")} />
    </View>
    <Text style={type.caption}>System chrome follows your device in System mode. The app keeps the supplied black and lime design.</Text>
  </Frame>;
}
export function HistoryScreen() {
  const [items, setItems] = useState<WorkoutLog[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async (next?: string) => { setLoading(true); setError(null);
    try { const page = await getWorkoutLogs(next); setItems(old => next ? [...old, ...page.items] : page.items); setCursor(page.nextCursor); }
    catch (value) { setError(errorMessage(value)); } finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  return <Frame><Header title="Workout History" />
    {error ? <ErrorCard message={error} onRetry={() => void load()} /> : null}
    {loading && !items.length ? <ActivityIndicator color={colors.lime} /> : null}
    {!loading && !items.length && !error ? <EmptyCard title="No workouts yet" detail="Finish a workout and it will appear here." /> : null}
    {items.map(log => <View key={log.id} style={{ padding: 15, backgroundColor: colors.panel, borderRadius: 12, borderWidth: 1, borderColor: colors.line, gap: 5 }}>
      <Text style={type.card}>{log.routineTitle ?? log.completedData?.routineTitle ?? "Workout"}</Text>
      <Text style={type.caption}>{new Date(log.completedAt).toLocaleDateString()} · {Math.round(log.durationSeconds / 60)} min · {log.completedData?.exercises?.length ?? 0} exercises</Text>
    </View>)}
    {cursor ? <AppButton title={loading ? "Loading..." : "Load More"} loading={loading} secondary onPress={() => void load(cursor)} /> : null}
  </Frame>;
}
export function StatisticsScreen() {
  const [summary, setSummary] = useState<ProfileSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  useFocusEffect(useCallback(() => { let live = true; void getProfileSummary(timeZone()).then(value => { if (live) setSummary(value); }).catch(value => { if (live) setError(errorMessage(value)); }); return () => { live = false; }; }, []));
  return <Frame><Header title="My Statistics" />
    {error ? <ErrorCard message={error} /> : null}
    {!summary && !error ? <ActivityIndicator color={colors.lime} /> : null}
    {summary ? [{ label: "Routines saved", value: summary.routineCount }, { label: "Workouts completed", value: summary.workoutCount },
      { label: "Current streak", value: `${summary.currentStreak} days` }, { label: "Training time", value: `${summary.totalMinutes} min` }].map(item =>
      <View key={item.label} style={{ borderRadius: 12, backgroundColor: colors.panel, padding: 20, borderWidth: 1, borderColor: colors.line }}>
        <Text style={type.caption}>{item.label}</Text><Text style={{ color: colors.lime, fontSize: 31, fontWeight: "800" }}>{item.value}</Text>
      </View>) : null}
    <AppButton title="View Workout History" secondary onPress={() => router.push("/history")} />
  </Frame>;
}
export function HelpScreen() { return <Frame><Header title="Help & Support" />
  <Text style={type.section}>Import help</Text><Text style={type.body}>Use a public Instagram, TikTok, or Facebook workout link. Private or restricted posts may not be readable.</Text>
  <Text style={type.section}>If analysis fails</Text><Text style={type.body}>Check that the link opens normally, then try again. Your original link stays in the import form so you can retry.</Text>
  <Text style={type.section}>Workout sessions</Text><Text style={type.body}>Completed sets and pending workout saves stay on this device until a successful sync.</Text>
  <Text style={type.caption}>Support contact is not configured yet. Error details shown in the app can help when reporting a problem.</Text>
  </Frame>; }
export function PrivacyScreen() { return <Frame><Header title="Data & Privacy" />
  <Text style={type.section}>Your workout data</Text><Text style={type.body}>This version uses an anonymous device identifier. Saved routines and completed workouts are stored on the service. Display name and preferences are stored on this device.</Text>
  <Text style={type.body}>Import processing temporarily downloads public videos and may use transcription and workout analysis services. Raw media is deleted from temporary processing storage after each job.</Text>
  <Text style={type.caption}>This is an in-app data explanation, not a published legal privacy policy.</Text>
  </Frame>; }
export function AboutScreen() { return <Frame><Header title="About" /><Brand /><Text style={type.body}>Save social workout ideas, make them your own, and train from one clean routine.</Text></Frame>; }
export function ComingSoonScreen() { return <Frame><Header title="Coming Soon" />
  <View style={{ alignItems: "center", paddingVertical: 50, gap: 20 }}><Icon name="sparkles" size={70} color={colors.lime} /><Text style={type.title}>Coming Soon</Text>
    <Text style={[type.body, { textAlign: "center" }]}>Share a workout straight from other apps is in development.</Text></View>
  <AppButton title="Got It" onPress={() => router.back()} />
  </Frame>; }
