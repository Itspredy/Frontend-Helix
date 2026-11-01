import { KG_TO_LB, recordedVolumeKg } from "@/lib/workout-validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Icon } from "@/components/icons";
import { Button, Field, formatTime, Header, Screen, TextAction, useNow } from "@/components/ui";
import { colors, textStyles } from "@/theme";

export default function CompleteScreen() {
  const router = useRouter();
  const { data, setWorkoutNote, saveWorkout, discardWorkout } = useApp();
  const [saving, setSaving] = useState(false);
  const now = useNow();
  const session = data.session;
  const sets = Object.values(session?.completed ?? {}).flat();
  const exerciseCount = Object.values(session?.completed ?? {}).filter(item => item.length).length;
  const volumeKg = recordedVolumeKg(sets);
  const volume = volumeKg === null ? "\u2014" : Math.round(data.preferences.units === "lb" ? volumeKg * KG_TO_LB : volumeKg).toLocaleString();
  const save = async () => { if (saving) return; setSaving(true); if (await saveWorkout()) router.replace("/"); else setSaving(false); };
  const discard = () => Alert.alert("Discard workout?", "This workout will not be saved.", [{ text: "Keep workout", style: "cancel" }, { text: "Discard", style: "destructive", onPress: () => { discardWorkout(); router.replace("/routine"); } }]);
  return <Screen><Header title="Workout complete" board onBack={discard} />
    <View style={{ alignItems: "center", paddingTop: 5 }}><View style={{ width: 94, height: 94, borderWidth: 4, borderColor: colors.ink, borderRadius: 47, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", marginBottom: 18 }}><Icon name="check" size={45} /></View><Text style={[textStyles.h1, { fontSize: 30, marginBottom: 9 }]}>Workout complete</Text><Text style={{ fontSize: 51, fontWeight: "900", letterSpacing: -3, color: colors.ink, marginTop: 6, marginBottom: 19 }}>{formatTime(session ? Math.floor(((session.finishedAt ?? now) - session.startedAt - (session.totalPausedMs ?? 0)) / 1000) : 0)}</Text></View>
    <View style={{ flexDirection: "row", gap: 8, marginVertical: 12 }}>{[[exerciseCount, "exercises"], [sets.length, "sets"], [volume, `${data.preferences.units} volume`]].map(([value, label]) => <View key={label} style={{ flex: 1, borderWidth: 2, borderColor: colors.ink, borderRadius: 12, backgroundColor: colors.surface, paddingVertical: 11, alignItems: "center" }}><Text style={{ color: colors.ink, fontSize: 19, fontWeight: "800" }}>{value}</Text><Text style={{ color: colors.muted, fontSize: 10 }}>{label}</Text></View>)}</View>
    <View style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 13, backgroundColor: colors.surface, padding: 12, marginTop: 16 }}><Field label="How did it feel? (saved on this device)" value={session?.note ?? ""} onChangeText={setWorkoutNote} multiline placeholder="Add a note (optional)…" /></View>
    <View style={{ gap: 11, marginTop: 17 }}><Button title={saving ? "Saving…" : "Save workout"} onPress={() => { void save(); }} disabled={!sets.length || saving} /><TextAction title="Discard workout" onPress={discard} /></View>
    {data.error ? <Text style={{ color: colors.error, marginTop: 9 }}>{data.error}</Text> : null}
    {!sets.length ? <Text style={{ color: colors.error, fontSize: 13 }}>Complete at least one set to save this workout.</Text> : null}
  </Screen>;
}
