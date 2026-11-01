import { useState } from "react";
import { router } from "expo-router";
import { EmptyCard, Frame, Header } from "@/components/design";
import { RoutineEditor } from "@/components/routine-editor";
import { useWorkoutApp } from "@/state/workout-app-state";
import type { RoutineDraft } from "@/types/workout";
export function ReviewScreen() {
  const { activeDraft, importError, updateDraft, saveDraft } = useWorkoutApp();
  const [saving, setSaving] = useState(false);
  if (!activeDraft) return <Frame><Header title="Review Workout" /><EmptyCard title="No workout to review" detail="Import a workout link first." onPress={() => router.replace("/add-workout")} action="Import Workout" /></Frame>;
  async function save(draft: RoutineDraft) {
    updateDraft(draft); setSaving(true);
    try { const ok = await saveDraft(draft); if (ok) router.replace("/"); } finally { setSaving(false); }
  }
  return <RoutineEditor heading="Review Workout" subtitle={`We found ${activeDraft.draft.exercises.length} exercises · ${activeDraft.sourcePlatform ?? "Social video"}`}
    initial={activeDraft.draft} sourceThumbUrl={activeDraft.sourceThumbUrl} error={importError} saving={saving} onSave={draft => void save(draft)} />;
}
