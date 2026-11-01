import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Button, Card, Eyebrow, Field, Header, Notice, Screen } from "@/components/ui";
import { colors } from "@/theme";

export default function ReviewScreen() {
  const router = useRouter();
  const { data, updateDraftTitle, selectDraftExercise, addDraftExercise, moveDraftExercise, saveDraft } = useApp();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const draft = data.draft;
  const save = async () => { if (saving) return; setSaving(true); const success = await saveDraft(); setSaving(false); if (success) router.replace(draft?.kind === "edit" ? "/routine" : "/saved"); else setError("Could not save. Check the fields and try again."); };
  return <Screen fixedAction={<Button title={saving ? "Saving…" : "Save workout"} disabled={saving} onPress={() => { void save(); }} />}>
    <Header title={draft?.kind === "edit" ? "Edit routine" : "Review routine"} back={draft?.kind === "edit" ? "/routine" : "/import"} />
    <Field label="Workout title" value={draft?.routine.title ?? ""} onChangeText={updateDraftTitle} />
    <Notice style={{ marginTop: 15 }}>{draft?.kind === "edit" ? "Changes will update this saved routine." : draft?.routine.mediaKind === "slideshow" ? "Review every exercise. Fill in sets and rest when the slides do not show them." : "Review the exercises before saving this workout."}</Notice>
    <Eyebrow>Exercises ({draft?.routine.exercises.length ?? 0})</Eyebrow>
    <View style={{ gap: 11 }}>{draft?.routine.exercises.map((item, index) => <Card key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><View style={{ width: 27, height: 27, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 7, backgroundColor: colors.lightYellow, alignItems: "center", justifyContent: "center" }}><Text style={{ fontWeight: "800", color: colors.ink }}>{index + 1}</Text></View><Pressable onPress={() => { selectDraftExercise(index); router.push("/edit"); }} style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: colors.ink, fontWeight: "800" }}>{item.name}</Text><Text style={{ color: colors.muted, fontSize: 11, marginTop: 2 }}>{item.sets > 0 ? `${item.sets} sets` : "Sets needed"}{item.reps ? ` × ${item.reps} reps` : ""} · {item.restSeconds >= 0 ? `${item.restSeconds}s rest` : "Rest needed"}</Text></Pressable><Pressable disabled={index === 0} onPress={() => moveDraftExercise(index, index - 1)} style={{ padding: 5, opacity: index === 0 ? 0.3 : 1 }}><Text style={{ color: colors.ink, fontSize: 17 }}>↑</Text></Pressable><Pressable disabled={index === draft.routine.exercises.length - 1} onPress={() => moveDraftExercise(index, index + 1)} style={{ padding: 5, opacity: index === draft.routine.exercises.length - 1 ? 0.3 : 1 }}><Text style={{ color: colors.ink, fontSize: 17 }}>↓</Text></Pressable></Card>)}</View>
    <View style={{ marginTop: 13 }}><Button title="+ Add exercise" variant="secondary" onPress={() => { addDraftExercise(); router.push("/edit"); }} /></View>
    {(data.error || error) ? <Text style={{ color: colors.error, fontWeight: "700", marginTop: 12 }}>{data.error || error}</Text> : null}
  </Screen>;
}
