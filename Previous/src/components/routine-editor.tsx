import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import * as Crypto from "expo-crypto";
import { Image } from "expo-image";
import { colors, type } from "@/theme";
import { AppButton, Field, Frame, Header, Icon, reviewArt } from "@/components/design";
import type { ExerciseDraft, RoutineDraft } from "@/types/workout";

export function RoutineEditor({ heading, subtitle, initial, error, onSave, saving, onBack, sourceThumbUrl }: {
  heading: string; subtitle: string; initial: RoutineDraft; error: string | null; onSave: (draft: RoutineDraft) => void;
  saving: boolean; onBack?: () => void; sourceThumbUrl?: string | null;
}) {
  const [draft, setDraft] = useState(initial);
  const patch = (value: Partial<RoutineDraft>) => setDraft(current => ({ ...current, ...value }));
  function patchExercise(index: number, value: Partial<ExerciseDraft>) {
    patch({ exercises: draft.exercises.map((exercise, position) => position === index ? { ...exercise, ...value } : exercise) });
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= draft.exercises.length) return;
    const items = [...draft.exercises]; const [item] = items.splice(from, 1); items.splice(to, 0, item); patch({ exercises: items });
  }
  return <Frame footer={<View style={{ paddingHorizontal: 18, paddingTop: 10 }}><AppButton title={saving ? "Saving Workout..." : "Save Workout"} loading={saving} onPress={() => onSave(draft)} /></View>}>
    <View style={{ height: 195, borderRadius: 16, overflow: "hidden" }}>
      <Image source={sourceThumbUrl ? { uri: sourceThumbUrl } : reviewArt} placeholder={reviewArt} contentFit="cover" style={{ width: "100%", height: "100%" }} />
      <View style={{ position: "absolute", top: 8, left: 8 }}><Header title="" /></View>
    </View>
    <View style={{ gap: 4 }}><Text style={type.title}>{heading}</Text><Text style={type.caption}>{subtitle}</Text></View>
    <Field label="Routine title" value={draft.title} onChangeText={title => patch({ title })} placeholder="Workout title" />
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={type.section}>Exercises ({draft.exercises.length})</Text>
      <Pressable onPress={() => patch({ exercises: [...draft.exercises, { id: Crypto.randomUUID(), name: "", sets: 3, reps: "10", restSeconds: 60, equipment: [] }] })}
        accessibilityRole="button" accessibilityLabel="Add exercise"><Text style={{ color: colors.lime, fontWeight: "700" }}>+ Add</Text></Pressable>
    </View>
    {draft.exercises.map((exercise, index) => <View key={exercise.id ?? `${index}-${exercise.name}`} style={{ padding: 12, borderRadius: 12,
      backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.line, gap: 9 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ color: colors.lime, fontWeight: "800" }}>{index + 1}.</Text>
        <View style={{ flex: 1 }}><Field value={exercise.name} onChangeText={name => patchExercise(index, { name })} placeholder="Exercise name" /></View>
        <Pressable onPress={() => move(index, index - 1)} disabled={index === 0} accessibilityLabel={`Move ${exercise.name} up`}><Icon name="arrow.up" color={index === 0 ? colors.line : colors.muted} size={17} fallback="↑" /></Pressable>
        <Pressable onPress={() => move(index, index + 1)} disabled={index === draft.exercises.length - 1} accessibilityLabel={`Move ${exercise.name} down`}><Icon name="arrow.down" color={index === draft.exercises.length - 1 ? colors.line : colors.muted} size={17} fallback="↓" /></Pressable>
        <Pressable onPress={() => patch({ exercises: draft.exercises.filter((_, position) => position !== index) })} accessibilityLabel={`Delete ${exercise.name}`}><Icon name="trash" color={colors.danger} size={17} /></Pressable>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}><Field label="Sets" value={exercise.sets?.toString() ?? ""} onChangeText={value => patchExercise(index, { sets: value ? Number(value.replace(/\D/g, "")) : undefined })} keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Field label="Reps" value={exercise.reps ?? ""} onChangeText={reps => patchExercise(index, { reps })} /></View>
        <View style={{ flex: 1 }}><Field label="Rest sec" value={exercise.restSeconds?.toString() ?? ""} onChangeText={value => patchExercise(index, { restSeconds: value ? Number(value.replace(/\D/g, "")) : undefined })} keyboardType="number-pad" /></View>
      </View>
      <Field label="Muscle group" value={exercise.muscleGroup ?? ""} onChangeText={muscleGroup => patchExercise(index, { muscleGroup })} placeholder="e.g. Chest" />
      <Field label="Equipment (comma separated)" value={exercise.equipment.join(", ")} onChangeText={equipment => patchExercise(index, { equipment: equipment.split(",").map(item => item.trim()).filter(Boolean) })} placeholder="e.g. dumbbells" />
      <Field label="Notes" value={exercise.notes ?? ""} onChangeText={notes => patchExercise(index, { notes })} placeholder="Optional coaching note" multiline />
    </View>)}
    {error ? <Text selectable style={{ color: colors.danger }}>{error}</Text> : null}
  </Frame>;
}
