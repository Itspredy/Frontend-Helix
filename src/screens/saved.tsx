import { useRouter } from "expo-router";
import { Alert, Platform, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Icon } from "@/components/icons";
import { Button, Screen, TextAction } from "@/components/ui";
import { colors, shadow, textStyles } from "@/theme";

export default function SavedScreen() {
  const router = useRouter();
  const { activeRoutine, startWorkout, data, retryVideo } = useApp();
  const download = activeRoutine ? data.downloads[activeRoutine.id] : null;
  const beginWorkout = () => {
    if (!activeRoutine) return;
    const start = () => { startWorkout(); router.push("/session"); };
    if (data.session && data.session.routineId !== activeRoutine.id) {
      Alert.alert("Another workout is active", "Starting this workout will replace your unfinished session.", [{ text: "Cancel", style: "cancel" }, { text: "Start", onPress: start }]);
    } else start();
  };
  return <Screen bottomNav><View style={{ alignItems: "center", paddingTop: 36 }}><View style={{ width: 94, height: 94, borderWidth: 4, borderColor: colors.ink, borderRadius: 47, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center", marginBottom: 18 }}><Icon name="check" size={45} /></View><Text style={[textStyles.h1, { fontSize: 30, marginBottom: 9 }]}>Workout saved</Text><Text style={[textStyles.muted, { textAlign: "center" }]}>{activeRoutine?.title ?? "Your workout"} is ready to train.</Text></View>
    <View style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 13, backgroundColor: colors.surface, padding: 16, marginTop: 23, marginBottom: 20, ...shadow }}><Text style={{ color: colors.ink, fontWeight: "800", fontSize: 15 }}>{activeRoutine?.exercises.length ?? 0} exercises{activeRoutine?.estimatedDurationMinutes ? ` · ${activeRoutine.estimatedDurationMinutes} min` : ""}</Text><Text style={[textStyles.muted, { fontSize: 13, marginTop: 7 }]}>Open it whenever you are ready for a focused session.</Text></View>
    <Text style={[textStyles.muted, { marginBottom: 12 }]}>{download?.state === "available" ? activeRoutine?.mediaKind === "slideshow" ? "Slides available offline" : "Video available offline" : download?.state === "downloading" ? `Saving ${activeRoutine?.mediaKind === "slideshow" ? "slides" : "video"} on this phone${download.progress == null ? "…" : ` · ${download.progress}%`}` : download?.error ?? "Media download is starting."}</Text>
    {Platform.OS !== "web" && download?.state === "failed" && activeRoutine ? <Button title={activeRoutine.mediaKind === "slideshow" ? "Retry slide download" : "Retry video download"} variant="secondary" onPress={() => { void retryVideo(activeRoutine.id); }} /> : null}
    <Button title="Start workout" onPress={beginWorkout} /><TextAction title="View in workouts" onPress={() => router.replace("/")} />
  </Screen>;
}
