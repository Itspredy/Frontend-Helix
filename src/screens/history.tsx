import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { api } from "@/lib/api";
import { Button, Card, Header, Screen } from "@/components/ui";
import { colors, textStyles } from "@/theme";

type WorkoutLog = { id: string; routineTitle: string; completedAt: string; durationSeconds: number; completedData: { exercises: { name: string; sets: unknown[] }[] } };
type Summary = { routineCount: number; workoutCount: number; currentStreak: number; totalMinutes: number };

export default function HistoryScreen() {
  const [items, setItems] = useState<WorkoutLog[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const request = useRef<AbortController | null>(null);
  const load = useCallback(async (next: string | null) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true); setError("");
    try {
      const [page, stats] = await Promise.all([
        api<{ items: WorkoutLog[]; nextCursor: string | null }>(`/workout-logs?limit=20${next ? `&cursor=${encodeURIComponent(next)}` : ""}`, { signal: controller.signal }),
        next ? Promise.resolve(null) : api<Summary>(`/profile/summary?timeZone=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")}`, { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      setItems(prev => next ? [...prev, ...page.items] : page.items);
      setCursor(page.nextCursor);
      if (stats) setSummary(stats);
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load workouts."); }
    finally { if (!controller.signal.aborted) setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void load(null); });
    return () => { active = false; request.current?.abort(); };
  }, [load]);
  return <Screen><Header title="Workout history" back="/settings" board />
    <Text style={[textStyles.h1, { marginBottom: 16 }]}>Your training</Text>
    {summary ? <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>{[[summary.workoutCount, "workouts"], [summary.totalMinutes, "minutes"], [summary.currentStreak, "day streak"]].map(([value, label]) => <View key={label} style={{ flex: 1, borderWidth: 2, borderColor: colors.ink, borderRadius: 11, backgroundColor: colors.surface, paddingVertical: 13, alignItems: "center" }}><Text style={{ color: colors.ink, fontWeight: "900", fontSize: 20 }}>{value}</Text><Text style={{ color: colors.muted, fontSize: 10 }}>{label}</Text></View>)}</View> : null}
    {loading && !items.length ? <Text style={textStyles.muted}>Loading workouts...</Text> : null}
    {!loading && !items.length && !error ? <Text style={textStyles.muted}>Your completed workouts will appear here.</Text> : null}
    <View style={{ gap: 12 }}>{items.map(log => <Card key={log.id}><Text style={{ color: colors.ink, fontSize: 16, fontWeight: "900" }}>{log.routineTitle}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>{new Date(log.completedAt).toLocaleDateString()} · {Math.floor(log.durationSeconds / 60)} min · {log.completedData.exercises.length} exercises</Text></Card>)}</View>
    {error ? <Text style={{ color: colors.error, marginTop: 12 }}>{error}</Text> : null}
    {cursor ? <View style={{ marginTop: 16 }}><Button title={loading ? "Loading…" : "Load more"} variant="secondary" disabled={loading} onPress={() => { void load(cursor); }} /></View> : null}
    {error ? <View style={{ marginTop: 12 }}><Button title="Retry" disabled={loading} variant="secondary" onPress={() => { void load(cursor && items.length ? cursor : null); }} /></View> : null}
  </Screen>;
}
