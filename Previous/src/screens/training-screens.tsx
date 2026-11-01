import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { colors, type } from "@/theme";
import { AppButton, EmptyCard, ErrorCard, Field, Frame, Header, Icon } from "@/components/design";
import { useWorkoutApp } from "@/state/workout-app-state";

function displayDuration(seconds: number) { return `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`; }
export function WorkoutScreen() {
  const { session, preferences, setCurrentExercise, toggleSet, pauseWorkout, resumeWorkout, abandonWorkout, finishWorkout, completionError } = useWorkoutApp();
  const [now, setNow] = useState(Date.now());
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [finishing, setFinishing] = useState(false);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const exercise = session?.routine.exercises[session.currentIndex];
  useEffect(() => { setWeight(""); setReps(exercise?.reps ?? ""); }, [exercise?.id]);
  if (!session || !exercise) return <Frame><Header title="Active Workout" /><EmptyCard title="No workout in progress" detail="Open a saved workout to start training." onPress={() => router.replace("/")} action="My Catalogs" /></Frame>;
  const completed = session.completed[exercise.id] ?? [];
  const totalSets = Math.max(1, exercise.sets ?? 1);
  const restLeft = session.restUntil ? Math.max(0, Math.ceil((new Date(session.restUntil).getTime() - (session.pausedAt ? new Date(session.pausedAt).getTime() : now)) / 1000)) : 0;
  const elapsed = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime() - session.pausedMs -
    (session.pausedAt ? now - new Date(session.pausedAt).getTime() : 0)) / 1000));
  const totalCompleted = Object.values(session.completed).flat().filter(Boolean).length;
  function abandon() { Alert.alert("End workout?", "Unfinished sets will not be logged.", [
    { text: "Keep training", style: "cancel" }, { text: "Discard", style: "destructive", onPress: () => { abandonWorkout(); router.replace("/"); } }
  ]); }
  function markSet(index: number) {
    const number = weight.trim() ? Number(weight) : null;
    if (number !== null && (!Number.isFinite(number) || number < 0)) return;
    const weightKg = number === null ? null : preferences.units === "lb" ? Math.round(number / 2.20462 * 100) / 100 : number;
    toggleSet(exercise!.id, index, reps.trim() || exercise!.reps || "", weightKg);
    if (preferences.haptics) void Haptics.selectionAsync();
  }
  async function finish() {
    setFinishing(true);
    try {
      const success = await finishWorkout();
      if (success || totalCompleted) router.replace({ pathname: "/workout-complete", params: { title: session!.routine.title, duration: String(elapsed), sets: String(totalCompleted) } });
    } finally { setFinishing(false); }
  }
  return <Frame footer={<View style={{ paddingHorizontal: 18, paddingTop: 10 }}><AppButton title="Finish Workout" onPress={() => void finish()} loading={finishing} disabled={!totalCompleted} /></View>}>
    <Header title="Workout" action={<Pressable onPress={abandon} accessibilityLabel="Exit workout"><Icon name="xmark" color={colors.muted} /></Pressable>} />
    <Text style={type.title}>{session.routine.title}</Text>
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={type.caption}>Exercise {session.currentIndex + 1} of {session.routine.exercises.length}</Text>
      <Text style={{ color: colors.lime, fontVariant: ["tabular-nums"] }}>{displayDuration(elapsed)}</Text>
    </View>
    <View style={{ height: 5, backgroundColor: colors.line, borderRadius: 4 }}><View style={{ width: `${(session.currentIndex + 1) / session.routine.exercises.length * 100}%`, height: 5, backgroundColor: colors.lime, borderRadius: 4 }} /></View>
    <View style={{ backgroundColor: colors.panel, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: 17, gap: 11 }}>
      <Text style={type.section}>{exercise.name}</Text>
      <Text style={type.caption}>{exercise.muscleGroup ?? "Workout"} · {exercise.equipment.join(", ") || "No equipment listed"}</Text>
      {exercise.notes ? <Text style={type.body}>{exercise.notes}</Text> : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Reps" value={reps} onChangeText={setReps} placeholder="Reps" /></View>
        <View style={{ flex: 1 }}><Field label={`Weight (${preferences.units})`} value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="Optional" /></View>
      </View>
      {Array.from({ length: totalSets }, (_, index) => <Pressable key={index} onPress={() => markSet(index)} disabled={!!session.pausedAt}
        accessibilityRole="checkbox" accessibilityState={{ checked: !!completed[index], disabled: !!session.pausedAt }}
        style={{ minHeight: 52, borderRadius: 10, borderWidth: 1, borderColor: completed[index] ? colors.lime : colors.line,
          backgroundColor: completed[index] ? "#293315" : colors.panelRaised, flexDirection: "row", alignItems: "center", paddingHorizontal: 13, gap: 11 }}>
        <Icon name={completed[index] ? "checkmark.circle.fill" : "circle"} color={completed[index] ? colors.lime : colors.muted} />
        <Text style={{ color: colors.white, fontWeight: "700" }}>Set {index + 1}</Text>
        {completed[index] ? <Text style={{ ...type.caption, marginLeft: "auto" }}>{completed[index].reps} reps</Text> : null}
      </Pressable>)}
    </View>
    {restLeft > 0 ? <View style={{ alignItems: "center", gap: 3, padding: 14, borderWidth: 1, borderColor: colors.lime, borderRadius: 15 }}>
      <Text style={type.caption}>Rest timer</Text><Text style={{ color: colors.lime, fontSize: 42, fontWeight: "800", fontVariant: ["tabular-nums"] }}>{displayDuration(restLeft)}</Text>
      <Pressable onPress={() => setCurrentExercise(session.currentIndex)}><Text style={{ color: colors.muted }}>Skip rest</Text></Pressable>
    </View> : null}
    <View style={{ flexDirection: "row", gap: 10 }}>
      <View style={{ flex: 1 }}><AppButton title="Previous" secondary disabled={session.currentIndex === 0} onPress={() => setCurrentExercise(session.currentIndex - 1)} /></View>
      <View style={{ flex: 1 }}><AppButton title="Next" secondary disabled={session.currentIndex === session.routine.exercises.length - 1} onPress={() => setCurrentExercise(session.currentIndex + 1)} /></View>
    </View>
    <AppButton title={session.pausedAt ? "Resume" : "Pause"} onPress={session.pausedAt ? resumeWorkout : pauseWorkout} secondary />
    {completionError ? <ErrorCard message={completionError} /> : null}
  </Frame>;
}
export function WorkoutCompleteScreen() {
  const params = useLocalSearchParams<{ title?: string; duration?: string; sets?: string }>();
  const { pendingCompletion, completionError, retryCompletion } = useWorkoutApp();
  const [retrying, setRetrying] = useState(false);
  const [saved, setSaved] = useState(false);
  async function retry() { setRetrying(true); try { if (await retryCompletion()) setSaved(true); } finally { setRetrying(false); } }
  const title = pendingCompletion?.completedData.routineTitle ?? params.title ?? "Workout";
  const duration = pendingCompletion?.durationSeconds ?? Number(params.duration ?? 0);
  const sets = pendingCompletion?.completedData.exercises.reduce((sum, item) => sum + item.sets.length, 0) ?? Number(params.sets ?? 0);
  return <Frame><Header title="Workout Complete" back={false} />
    <View style={{ alignItems: "center", paddingVertical: 34, gap: 16 }}>
      <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" }}><Icon name="checkmark" size={56} color={colors.black} fallback="✓" /></View>
      <Text style={[type.title, { textAlign: "center" }]}>{pendingCompletion && !saved ? "Workout finished" : "Well done!"}</Text>
      <Text style={type.caption}>{title}</Text>
    </View>
    <View style={{ flexDirection: "row", gap: 10 }}>
      {[{ label: "Duration", value: displayDuration(duration) }, { label: "Sets completed", value: String(sets) }].map(item => <View key={item.label}
        style={{ flex: 1, borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: 18, backgroundColor: colors.panel, alignItems: "center", gap: 5 }}>
        <Text style={{ color: colors.white, fontSize: 24, fontWeight: "800" }}>{item.value}</Text><Text style={type.caption}>{item.label}</Text>
      </View>)}
    </View>
    {pendingCompletion && !saved ? <ErrorCard message={completionError ?? "Your workout is saved on this device and will sync when you retry."} onRetry={() => void retry()} label={retrying ? "Saving..." : "Retry Save"} /> : null}
    <AppButton title="Back to My Catalogs" onPress={() => router.replace("/")} />
  </Frame>;
}
