import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Icon } from "@/components/icons";
import { Button, Eyebrow, Field, Header, Screen } from "@/components/ui";
import { colors } from "@/theme";
import { exerciseError, parseInteger } from "@/lib/workout-validation";
import type { Exercise } from "@/types/model";

export default function EditScreen() {
  const { data } = useApp();
  const original = data.draft?.routine.exercises[data.draft.editIndex];
  return <ExerciseEditor key={original?.id ?? "missing"} original={original} />;
}
function ExerciseEditor({ original }: { original?: Exercise }) {
  const router = useRouter();
  const { data, updateDraftExercise, deleteDraftExercise } = useApp();
  const [entry, setEntry] = useState<Exercise | null>(original ?? null);
  const [error, setError] = useState("");
  const [sets, setSets] = useState(String(original?.sets ?? 1));
  const [rest, setRest] = useState(original?.restSeconds !== undefined && original.restSeconds >= 0 ? String(original.restSeconds) : "");
  const [slide, setSlide] = useState(original?.slideIndex ? String(original.slideIndex) : "");
  const update = (values: Partial<Exercise>) => setEntry(prev => prev ? { ...prev, ...values } : prev);
  const setsError = parseInteger(sets, 1) === null ? "Enter a whole number of 1 or more." : "";
  const restError = parseInteger(rest, 0) === null ? "Enter a whole number of 0 or more." : "";
  const slideCount = data.draft?.routine.slideCount ?? 0;
  const slideError = data.draft?.routine.mediaKind === "slideshow" && slide.trim() && (parseInteger(slide, 1) === null || Number(slide) > slideCount) ? `Enter a slide from 1 to ${slideCount}.` : "";
  const done = () => {
    if (!entry) { setError("Exercise unavailable."); return; }
    if (setsError || restError || slideError) { setError("Correct the highlighted fields."); return; }
    const updated = { ...entry, name: entry.name.trim(), sets: parseInteger(sets, 1)!, restSeconds: parseInteger(rest, 0)!, slideIndex: data.draft?.routine.mediaKind === "slideshow" && slide.trim() ? parseInteger(slide, 1) : null };
    const invalid = exerciseError(updated);
    if (invalid) { setError(invalid); return; }
    updateDraftExercise(updated); router.replace("/review");
  };
  return <Screen fixedAction={<Button title="Done" onPress={done} />}>
    <Header title="Edit exercise" back="/review" board />
    <Field label="Exercise name" value={entry?.name ?? ""} onChangeText={name => update({ name })} />
    <View style={{ flexDirection: "row", gap: 10, marginTop: 7 }}><View style={{ flex: 1 }}><Field label="Sets" value={sets} onChangeText={setSets} keyboardType="number-pad" />{setsError ? <Text style={{ color: colors.error }}>{setsError}</Text> : null}</View><View style={{ flex: 1 }}><Field label="Rep range" value={entry?.reps ?? ""} onChangeText={reps => update({ reps })} /></View></View>
    <View style={{ borderTopWidth: 2, borderColor: colors.ink, marginTop: 18, paddingTop: 2 }}><Eyebrow>Training details</Eyebrow>{data.draft?.routine.mediaKind === "slideshow" ? <><Field label={`Source slide (1–${slideCount}, optional)`} value={slide} onChangeText={setSlide} keyboardType="number-pad" />{slideError ? <Text style={{ color: colors.error }}>{slideError}</Text> : null}</> : null}<Field label="Rest seconds" value={rest} onChangeText={setRest} keyboardType="number-pad" />{restError ? <Text style={{ color: colors.error }}>{restError}</Text> : null}<Field label="Equipment (comma separated)" value={entry?.equipment.join(", ") ?? ""} onChangeText={value => update({ equipment: value.split(",").map(part => part.trim()).filter(Boolean) })} /><Field label="Muscle group" value={entry?.muscleGroup ?? ""} onChangeText={muscleGroup => update({ muscleGroup })} /><Field label="Notes" value={entry?.notes ?? ""} onChangeText={notes => update({ notes })} multiline /></View>
    {error ? <Text style={{ color: colors.error, marginTop: 10 }}>{error}</Text> : null}
    <Pressable onPress={() => { deleteDraftExercise(); router.replace("/review"); }} style={{ flexDirection: "row", alignItems: "center", gap: 7, marginTop: 13, paddingVertical: 12 }}><Icon name="trash" size={16} color="#AD4032" /><Text style={{ color: "#AD4032", fontSize: 13, fontWeight: "800" }}>Delete exercise</Text></Pressable>
  </Screen>;
}
