import { activeSetKey } from "@/lib/workout-validation";
import { useRef, useState } from "react";
import { useRouter } from "expo-router";
import { Alert, Pressable, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useApp } from "@/state/app";
import { Button, Field, ProgressBar, Screen, useNow } from "@/components/ui";
import { colors, shadow, textStyles } from "@/theme";

function stopwatch(seconds: number) { return seconds < 60 ? String(seconds) : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`; }

export default function SessionScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { activeRoutine, data, completeSet, updateSetInput, discardWorkout, setElapsed, pauseWorkout, resumeWorkout, enterVideoPreview } = useApp();
  const [error, setError] = useState("");
  const completing = useRef(false);
  useNow();
  const session = data.session;
  const exercise = activeRoutine?.exercises[session?.exerciseIndex ?? 0];
  if (!session || !activeRoutine || !exercise) return <Screen><Text style={textStyles.muted}>Workout unavailable.</Text><Button title="Back to workouts" onPress={() => router.replace("/")} /></Screen>;
  const completed = session.completed[session.exerciseIndex]?.length ?? 0;
  const total = activeRoutine.exercises.reduce((sum, e) => sum + e.sets, 0);
  const finished = Object.values(session.completed).reduce((sum, sets) => sum + sets.length, 0);
  const elapsed = Math.max(0, setElapsed());
  const circumference = 2 * Math.PI * 82, progress = elapsed % 60 / 60;
  const end = () => Alert.alert("End workout?", "Your unfinished workout will be discarded.", [{ text: "Keep training", style: "cancel" }, { text: "End workout", style: "destructive", onPress: () => { discardWorkout(); router.replace("/routine"); } }]);
  const setInput = session.setInput ?? { reps: "", weight: "", units: data.preferences.units };
  const finishSet = () => {
    if (session.pausedAt || completing.current) return;
    const result = completeSet(activeSetKey(session));
    if (result) { setError(result); return; }
    completing.current = true;
    const lastSet = completed + 1 >= exercise.sets, lastExercise = session.exerciseIndex === activeRoutine.exercises.length - 1;
    router.replace(lastSet && lastExercise ? "/complete" : "/rest");
  };
  return <Screen>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 25 }}><Pressable onPress={end} style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 9, backgroundColor: colors.surface, paddingHorizontal: 13, paddingVertical: 10, ...shadow, shadowOffset: { width: 2, height: 2 } }}><Text style={{ fontWeight: "900", color: colors.ink }}>✕  End</Text></Pressable><View style={{ flex: 1 }}><Text style={{ textAlign: "center", fontSize: 12, fontWeight: "900", color: colors.ink, marginBottom: 8 }}>Set {Math.min(exercise.sets, completed + 1)}/{exercise.sets} · Exercise {session.exerciseIndex + 1}/{activeRoutine.exercises.length}</Text><ProgressBar progress={total ? Math.round(finished / total * 100) : 0} /></View></View>
    <View style={{ alignItems: "center", justifyContent: "center", minHeight: Math.max(250, Math.min(height * 0.37, 340)) }}><Text numberOfLines={2} adjustsFontSizeToFit style={{ color: colors.ink, fontSize: 31, fontWeight: "900", textAlign: "center", marginBottom: 20 }}>{exercise.name}</Text><View style={{ width: 190, height: 190, alignItems: "center", justifyContent: "center" }}><Svg width={190} height={190} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}><Circle cx={95} cy={95} r={91} stroke={colors.ink} strokeWidth={2} fill={colors.surface} /><Circle cx={95} cy={95} r={82} stroke={colors.track} strokeWidth={12} fill="none" /><Circle cx={95} cy={95} r={82} stroke="#FFE27B" strokeWidth={12} fill="none" strokeDasharray={`${circumference * progress} ${circumference}`} /><Circle cx={95} cy={95} r={76} stroke={colors.ink} strokeWidth={2} fill="none" /></Svg><Text style={{ fontSize: elapsed >= 60 ? 52 : 74, fontWeight: "900", color: colors.ink, fontVariant: ["tabular-nums"] }}>{stopwatch(elapsed)}</Text></View></View>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 13, marginBottom: 11, borderWidth: 2, borderColor: colors.ink, borderRadius: 11, backgroundColor: "#E5F3EF", ...shadow, shadowOffset: { width: 2, height: 2 } }}><Text style={{ fontSize: 22 }}>💡</Text><Text style={{ flex: 1, fontSize: 12, lineHeight: 17, color: colors.ink }}>{exercise.notes || "Move at your own pace."}</Text></View>
    <Pressable onPress={() => { enterVideoPreview(); router.push({ pathname: "/player", params: { from: "session", exerciseId: exercise.id } }); }} style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 11, backgroundColor: colors.surface, minHeight: 53, paddingHorizontal: 14, justifyContent: "center", ...shadow, shadowOffset: { width: 2, height: 2 } }}><Text style={{ color: colors.ink, fontWeight: "900", fontSize: 14 }}>{activeRoutine.mediaKind === "slideshow" ? "▣  View slide" : "▷  Watch video"}</Text></Pressable>
    <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
      <View style={{ flex: 1 }}><Field label="Reps (optional)" value={setInput.reps} keyboardType="number-pad" onChangeText={reps => { updateSetInput({ ...setInput, reps }); setError(""); }} /></View>
      <View style={{ flex: 1 }}><Field label={`Weight (${setInput.units}, optional)`} value={setInput.weight} keyboardType="decimal-pad" onChangeText={weight => { updateSetInput({ ...setInput, weight }); setError(""); }} /></View>
    </View>
    {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
    <View style={{ flexDirection: "row", gap: 9, marginTop: 16 }}><View style={{ flex: 1 }}><Button title={session.pausedAt ? "▶  Resume" : "◉  Pause"} variant="secondary" onPress={session.pausedAt ? resumeWorkout : pauseWorkout} /></View><View style={{ flex: 1 }}><Button title="Complete ✓" onPress={finishSet} disabled={!!session.pausedAt} /></View></View>
  </Screen>;
}
