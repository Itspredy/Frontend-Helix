import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Svg, { Circle } from "react-native-svg";
import { colors, type } from "@/theme";
import { AppButton, ErrorCard, Field, Frame, Header, Icon } from "@/components/design";
import { useWorkoutApp } from "@/state/workout-app-state";
import type { ImportStage } from "@/types/workout";

function supportedLink(value: string) {
  try { const url = new URL(value); const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && ["instagram.com", "tiktok.com", "facebook.com", "fb.watch"].some(domain => host === domain || host.endsWith("." + domain));
  } catch { return false; }
}
const stages: { label: string; values: ImportStage[] }[] = [
  { label: "Reading the link", values: ["CREATED", "DOWNLOADING", "DOWNLOADED"] },
  { label: "Finding exercises", values: ["CAPTION_CHECK", "AUDIO_EXTRACT", "TRANSCRIBING"] },
  { label: "Detecting sets & reps", values: ["TEXT_ANALYSIS"] },
  { label: "Building your routine", values: ["SCENE_DETECT", "FRAME_ANALYSIS", "DRAFT_READY", "CLEANUP", "DONE"] }
];
export function ImportScreen() {
  const { startImport, importError, pendingRequest, activeImport } = useWorkoutApp();
  const [url, setUrl] = useState(pendingRequest?.sourceUrl ?? "");
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (pendingRequest && !url) setUrl(pendingRequest.sourceUrl); }, [pendingRequest, url]);
  async function submit() {
    const value = url.trim();
    if (!supportedLink(value)) { setLocalError("Paste a public Instagram, TikTok, or Facebook HTTPS link."); return; }
    setLocalError(null); setBusy(true);
    try { if (await startImport(value)) router.replace("/analyzing"); } finally { setBusy(false); }
  }
  return <Frame><Header title="" />
    <View style={{ alignItems: "center", gap: 13, paddingVertical: 12 }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 1, borderColor: "#47314C", backgroundColor: "#251629", boxShadow: "0 0 40px rgba(159,53,187,.3)", alignItems: "center", justifyContent: "center" }}>
        <Icon name="link" size={43} />
      </View>
      <Text style={type.title}>Import Workout</Text>
      <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>Turn social videos into structured workouts you can train.</Text>
    </View>
    <Field label="Workout video link" value={url} onChangeText={setUrl} placeholder="Paste a Reel, TikTok, or Facebook link" keyboardType="url" autoCapitalize="none" />
    <View style={{ flexDirection: "row", justifyContent: "space-around", paddingVertical: 7 }}>
      {["Instagram", "TikTok", "Facebook"].map(label => <View key={label} style={{ alignItems: "center", gap: 5 }}>
        <Icon name={label === "Instagram" ? "camera" : label === "Facebook" ? "person.2" : "play.rectangle"} size={25} />
        <Text style={type.caption}>{label}</Text></View>)}
    </View>
    {localError || importError ? <ErrorCard message={localError ?? importError!} onRetry={localError ? undefined : () => void submit()} /> : null}
    <AppButton title="Analyze Workout →" onPress={() => void submit()} loading={busy} />
    {activeImport ? <AppButton title="Continue previous import" onPress={() => router.push("/analyzing")} secondary /> : null}
    <View style={{ gap: 15, paddingTop: 14 }}>
      {["We find exercises from the video", "Review sets, reps and rest times", "Save to your library", "Start training"].map((item, index) =>
        <View key={item} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ width: 37, height: 37, borderWidth: 1, borderColor: colors.lime, borderRadius: 19, alignItems: "center", justifyContent: "center" }}>
            <Icon name={(["sparkles", "list.number", "bookmark", "figure.strengthtraining.traditional"] as const)[index]} size={18} color={colors.lime} />
          </View><Text style={type.body}>{item}</Text>
        </View>)}
    </View>
  </Frame>;
}
export function AnalyzingScreen() {
  const { activeImport, importJob, importError, activeDraft, refreshImport, clearImport } = useWorkoutApp();
  useEffect(() => { if (!activeImport) return; void refreshImport(); const timer = setInterval(() => void refreshImport(), 2500); return () => clearInterval(timer); }, [activeImport?.id, refreshImport]);
  useEffect(() => { if (activeDraft) router.replace("/review-routine"); }, [activeDraft]);
  if (!activeImport) return <Frame><Header title="Analyzing Workout" /><ErrorCard message="There is no active import. Add a new workout link." onRetry={() => router.replace("/add-workout")} label="Add Workout" /></Frame>;
  const failed = importJob?.status === "FAILED" || importJob?.status === "REJECTED";
  const completed = importJob?.status === "COMPLETED";
  const stageIndex = Math.max(0, stages.findIndex(item => item.values.includes(importJob?.stage ?? "CREATED")));
  return <Frame><Header title="" />
    <Text style={type.title}>{failed ? "Could not import" : completed ? "Workout saved" : "Analyzing Workout..."}</Text>
    <Text style={type.caption}>{failed ? "Your link is still available for another attempt." : "We’ll show the routine as soon as it is ready."}</Text>
    {!failed && !completed ? <View style={{ alignItems: "center", marginVertical: 17 }}>
      <Svg width={164} height={164} viewBox="0 0 164 164"><Circle cx={82} cy={82} r={67} stroke={colors.line} strokeWidth={10} fill="none" />
        <Circle cx={82} cy={82} r={67} stroke={colors.lime} strokeWidth={10} fill="none" strokeLinecap="round"
          strokeDasharray={`${((stageIndex + 1) / stages.length) * 421} 421`} rotation={-90} origin="82,82" /></Svg>
      <View style={{ position: "absolute", top: 61, alignItems: "center" }}><Icon name="dumbbell.fill" size={31} /><Text style={{ color: colors.white, marginTop: 3 }}>Working...</Text></View>
    </View> : null}
    {failed ? <ErrorCard message={importJob?.errorMessage ?? importError ?? "We couldn't read this workout. Try another public link."} /> : null}
    {importError && !failed ? <ErrorCard message={importError} onRetry={() => void refreshImport()} /> : null}
    {!failed && !completed ? <View style={{ gap: 19, padding: 10 }}>
      {stages.map((item, index) => <View key={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 13 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: index <= stageIndex ? colors.lime : colors.muted,
          backgroundColor: index < stageIndex ? colors.lime : colors.screen, alignItems: "center", justifyContent: "center" }}>
          {index < stageIndex ? <Icon name="checkmark" size={12} color={colors.black} fallback="✓" /> : null}</View>
        <Text style={{ color: index <= stageIndex ? colors.white : colors.muted, fontSize: 15 }}>{item.label}</Text>
        {index === stageIndex ? <ActivityIndicator size="small" color={colors.lime} /> : null}
      </View>)}
    </View> : null}
    <View style={{ borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, padding: 16, borderRadius: 14, gap: 5 }}>
      <Text style={{ color: colors.lime, fontWeight: "700" }}>Pro tip</Text><Text style={type.caption}>A clear public video gives the best chance of finding the full workout.</Text>
    </View>
    {failed ? <AppButton title="Try another link" onPress={() => { void clearImport(); router.replace("/add-workout"); }} /> : null}
    {completed ? <AppButton title="View saved workouts" onPress={() => { void clearImport(); router.replace("/"); }} /> : null}
  </Frame>;
}
