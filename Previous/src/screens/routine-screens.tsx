import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { colors, type } from "@/theme";
import { useWorkoutApp } from "@/state/workout-app-state";
import { AppButton, EmptyCard, ErrorCard, Frame, Header, Icon, RoutineImage, reviewArt } from "@/components/design";
import { RoutineEditor } from "@/components/routine-editor";
import type { RoutineDraft } from "@/types/workout";

export function RoutineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { routines, libraryError, refreshLibrary, removeRoutine, startWorkout, session } = useWorkoutApp();
  const routine = routines.find(item => item.id === id);
  useEffect(() => { if (!routine) void refreshLibrary(); }, [id]);
  if (!routine) return <Frame><Header title="Workout" />
    <EmptyCard title="Workout unavailable" detail="It may have been deleted. Refresh the library." onPress={() => void refreshLibrary()} action="Refresh" />
    {libraryError ? <ErrorCard message={libraryError} /> : null}</Frame>;
  async function remove() { if (await removeRoutine(routine!.id)) router.replace("/"); }
  function confirmDelete() { Alert.alert("Delete workout?", "This removes the saved routine. Completed workout history remains.", [
    { text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => void remove() }
  ]); }
  function begin() {
    if (session && session.routine.id !== routine!.id) {
      Alert.alert("Replace active workout?", "Your current workout will be discarded.", [
        { text: "Keep current", style: "cancel" }, { text: "Start new", style: "destructive", onPress: () => { startWorkout(routine!); router.push("/workout"); } }
      ]);
      return;
    }
    if (!session) startWorkout(routine!);
    router.push("/workout");
  }
  return <Frame footer={<View style={{ paddingHorizontal: 18, paddingTop: 10 }}><AppButton title={session?.routine.id === routine.id ? "Resume Workout" : "Start Workout"} onPress={begin} /></View>}>
    <Header title="Workout" action={<Pressable onPress={confirmDelete} accessibilityRole="button" accessibilityLabel="Delete workout"><Icon name="trash" color={colors.danger} /></Pressable>} />
    <View style={{ height: 210, borderRadius: 15, overflow: "hidden" }}><RoutineImage routine={routine} style={{ width: "100%", height: "100%" }} /></View>
    <View style={{ gap: 5 }}><Text style={type.title}>{routine.title}</Text>
      <Text style={type.caption}>{routine.exercises.length} exercises · {routine.estimatedDurationMinutes ?? "—"} min · {routine.source.platform ?? "Saved workout"}</Text></View>
    {routine.sourceUrl ? <Pressable onPress={() => void Linking.openURL(routine.sourceUrl!)}><Text style={{ color: colors.lime }}>Open original video ↗</Text></Pressable> : null}
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={type.section}>Exercises</Text>
      <Pressable onPress={() => router.push({ pathname: "/routine/edit/[id]", params: { id: routine.id } })}><Text style={{ color: colors.lime }}>Edit Routine</Text></Pressable></View>
    {routine.exercises.map((exercise, index) => <View key={exercise.id} style={{ padding: 14, backgroundColor: colors.panel, borderRadius: 12,
      borderWidth: 1, borderColor: colors.line, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Text style={{ color: colors.lime, fontWeight: "800" }}>{index + 1}.</Text>
      <View style={{ flex: 1 }}><Text style={type.card}>{exercise.name}</Text>
        <Text style={type.caption}>{exercise.sets ?? 1} sets · {exercise.reps ?? "as many as possible"} reps · {exercise.restSeconds ?? 0}s rest</Text>
        {exercise.notes ? <Text style={type.caption}>{exercise.notes}</Text> : null}</View>
    </View>)}
    {libraryError ? <ErrorCard message={libraryError} /> : null}
  </Frame>;
}
export function RoutineEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { routines, libraryError, saveRoutineEdits } = useWorkoutApp();
  const [saving, setSaving] = useState(false);
  const routine = routines.find(item => item.id === id);
  if (!routine) return <Frame><Header title="Edit Routine" /><EmptyCard title="Routine not found" detail="Return to your catalog." /></Frame>;
  async function save(draft: RoutineDraft) {
    setSaving(true); try { if (await saveRoutineEdits(routine!.id, draft)) router.back(); } finally { setSaving(false); }
  }
  return <RoutineEditor heading="Edit Workout" subtitle="Update exercises and order" initial={{ title: routine.title,
    estimatedDurationMinutes: routine.estimatedDurationMinutes ?? undefined, exercises: routine.exercises.map(e => ({ ...e })) }}
    sourceThumbUrl={routine.source.thumbnailUrl} saving={saving} error={libraryError} onSave={draft => void save(draft)} />;
}
