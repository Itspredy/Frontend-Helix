import { useCallback, useEffect, useRef } from "react";
import { useRouter } from "expo-router";
import { Text, View, useWindowDimensions } from "react-native";
import { useAudioPlayer } from "expo-audio";
import { useApp } from "@/state/app";
import { Button, Screen, useNow } from "@/components/ui";
import { colors } from "@/theme";

export default function RestScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { activeRoutine, data, nextExercise } = useApp();
  const clock = useNow();
  const sound = useAudioPlayer(require("../../assets/repcut/rest-done.wav"));
  const advanced = useRef(false);
  const session = data.session;
  const remaining = Math.max(0, Math.ceil(((session?.restUntil ?? clock) - clock) / 1000));
  const done = session?.completed[session.exerciseIndex]?.length ?? 0;
  const current = activeRoutine?.exercises[session?.exerciseIndex ?? 0];
  const next = done < (current?.sets ?? 1) ? `Get ready for Set ${done + 1} of ${current?.sets ?? 1}` : `Get ready for ${activeRoutine?.exercises[(session?.exerciseIndex ?? 0) + 1]?.name ?? "the next exercise"}`;
  const advance = useCallback(() => { if (advanced.current) return; advanced.current = true; const route = nextExercise(); router.replace(route === "complete" ? "/complete" : "/session"); }, [nextExercise, router]);
  useEffect(() => { if (session && remaining === 0 && !advanced.current) { if (data.preferences.sound) sound.play(); advance(); } }, [remaining, session, data.preferences.sound, sound, advance]);
  if (!session || !activeRoutine) return <Screen><Text style={{ color: colors.muted }}>Workout unavailable.</Text><Button title="Back to workouts" onPress={() => router.replace("/")} /></Screen>;
  return <Screen><View style={{ minHeight: Math.max(470, height * 0.7), justifyContent: "center", alignItems: "center" }}><Text style={{ color: colors.ink, fontSize: 43, fontWeight: "900", marginBottom: 8 }}>Rest</Text><Text style={{ color: colors.ink, fontSize: 18, fontWeight: "800", textAlign: "center", marginBottom: 32 }}>{next}</Text><Text style={{ color: colors.ink, fontSize: 92, fontWeight: "900", letterSpacing: -7 }}>{remaining}</Text><Text style={{ color: colors.muted, fontSize: 14, marginBottom: 38 }}>seconds</Text><View style={{ width: "75%" }}><Button title="Skip Rest →" onPress={advance} /></View></View></Screen>;
}
