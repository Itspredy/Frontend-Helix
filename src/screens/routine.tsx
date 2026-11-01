import { useState } from "react";
import { useRouter } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import { Alert, Image, Linking, Modal, Platform, Pressable, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { Button, Header, Screen } from "@/components/ui";
import { VideoThumb } from "@/components/video-thumb";
import { localVideoUri } from "@/lib/offline-video";
import { localSlideUris } from "@/lib/offline-slides";
import { colors, shadow, textStyles } from "@/theme";

function Hero({ uri, cover, slides, onPress }: { uri: string | null; cover: string | null; slides: boolean; onPress: () => void }) {
  const player = useVideoPlayer(uri);
  return <Pressable onPress={onPress} style={{ height: 185, borderWidth: 2, borderColor: colors.ink, borderRadius: 13, overflow: "hidden", backgroundColor: colors.track, alignItems: "center", justifyContent: "center", ...shadow }}>
    {uri ? <VideoView player={player} style={{ position: "absolute", width: "100%", height: "100%" }} nativeControls={false} contentFit="cover" /> : cover ? <Image source={{ uri: cover }} style={{ position: "absolute", width: "100%", height: "100%" }} resizeMode="cover" /> : <Text style={{ color: colors.muted }}>Preview unavailable</Text>}
    <View style={{ minWidth: 48, height: 48, paddingHorizontal: 9, borderRadius: 24, borderWidth: 3, borderColor: colors.ink, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: slides ? 12 : 22, color: colors.ink, fontWeight: "900" }}>{slides ? "SLIDES" : "▶"}</Text></View>
  </Pressable>;
}

export default function RoutineScreen() {
  const router = useRouter();
  const { activeRoutine, data, beginEditRoutine, selectDraftExercise, addDraftExercise, deleteRoutine, deleteExercise, updateRoutineRest, retryVideo, startWorkout } = useApp();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [restMenu, setRestMenu] = useState(false);
  if (!activeRoutine) return <Screen><Header title="Workout" /><Text style={textStyles.muted}>Workout unavailable.</Text><Button title="Back to workouts" variant="secondary" onPress={() => router.replace("/")} /></Screen>;
  const routine = activeRoutine;
  const restLabel = routine.exercises.every(e => e.restSeconds === routine.exercises[0]?.restSeconds) ? `${routine.exercises[0]?.restSeconds ?? data.preferences.rest}s` : "Mixed";
  const videoUri = localVideoUri(routine.id);
  const slideUris = routine.mediaKind === "slideshow" ? localSlideUris(routine.id, routine.slideCount ?? 0) : null;
  const isSlides = routine.mediaKind === "slideshow";
  const download = data.downloads[routine.id];
  const edit = (index: number) => { beginEditRoutine(); selectDraftExercise(index); router.push("/edit"); };
  const remove = (index: number) => Alert.alert("Delete exercise?", `Remove ${routine.exercises[index].name}?`, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => { void deleteExercise(index); } }]);
  const openVideo = (exerciseId?: string) => router.push({ pathname: "/player", params: { from: "routine", ...(exerciseId ? { exerciseId } : {}) } });
  const openSource = () => { if (routine.sourceUrl?.startsWith("https://")) void Linking.openURL(routine.sourceUrl); };
  const beginWorkout = () => {
    if (data.session && data.session.routineId !== routine.id) {
      Alert.alert("Another workout is active", "Starting this workout will replace your unfinished session.", [{ text: "Cancel", style: "cancel" }, { text: "Start", onPress: () => { startWorkout(); router.push("/session"); } }]);
      return;
    }
    startWorkout(); router.push("/session");
  };
  return <Screen fixedAction={<Button title="Start Workout" onPress={beginWorkout} />}>
    <Header title="" back="/" board right={<Pressable accessibilityLabel="Workout options" onPress={() => setMenu(true)} style={{ width: 40, height: 40, borderWidth: 2, borderColor: colors.ink, borderRadius: 9, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 24, color: colors.ink }}>⋯</Text></Pressable>} />
    <Text style={[textStyles.h1, { fontSize: 29, lineHeight: 34, marginBottom: 5 }]}>{routine.title}</Text>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 16 }}><Text style={{ color: colors.muted, fontSize: 13 }}>{routine.sourcePlatform ? `From ${routine.sourcePlatform}` : "Saved workout"}</Text>{routine.sourceUrl ? <Pressable onPress={openSource}><Text style={{ color: "#AA7505", fontSize: 13, fontWeight: "900" }}>· View Original</Text></Pressable> : null}</View>
    <Hero uri={isSlides ? null : videoUri} cover={slideUris?.[0] ?? routine.thumbnailUrl ?? null} slides={isSlides} onPress={() => openVideo()} />
    {download?.state !== "available" ? <View style={{ marginTop: 9, flexDirection: "row", justifyContent: "space-between", gap: 8, alignItems: "center" }}><Text style={{ flex: 1, color: colors.muted, fontSize: 11 }}>{download?.state === "downloading" ? `Saving ${isSlides ? "slides" : "video"} offline${download.progress == null ? "…" : ` · ${download.progress}%`}` : download?.error ?? `${isSlides ? "Slides" : "Video"} not yet on this phone.`}</Text>{Platform.OS !== "web" && download?.state !== "downloading" ? <Pressable onPress={() => { void retryVideo(routine.id); }}><Text style={{ fontWeight: "900", color: colors.ink }}>Retry</Text></Pressable> : null}</View> : null}
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 18, marginBottom: 12 }}><Text style={{ color: colors.ink, fontWeight: "900", fontSize: 15 }}>Exercises ({routine.exercises.length}){routine.estimatedDurationMinutes ? <Text style={{ color: "#AA7505" }}> ~{routine.estimatedDurationMinutes} min</Text> : null}</Text><Pressable onPress={() => setRestMenu(true)} style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: colors.surface, padding: 8 }}><Text style={{ color: colors.ink, fontSize: 10, fontWeight: "900" }}>Rest time {restLabel} ⌄</Text></Pressable></View>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}><View style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: "#E5F3EF", paddingHorizontal: 10, paddingVertical: 8, ...shadow, shadowOffset: { width: 2, height: 2 } }}><Text style={{ fontSize: 10, fontWeight: "900", color: colors.ink }}>{routine.exercises.some(e => e.equipment?.length) ? "EQUIPMENT WORKOUT" : "BODYWEIGHT"}</Text></View><Pressable onPress={() => { beginEditRoutine(); router.push("/review"); }}><Text style={{ color: "#AA7505", fontSize: 11, fontWeight: "900" }}>Reorder exercise</Text></Pressable></View>
    <View style={{ gap: 9 }}>{routine.exercises.map((exercise, index) => <View key={exercise.id} style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 12, backgroundColor: colors.surface, ...shadow, shadowOffset: { width: 2, height: 2 }, padding: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
        <View style={{ width: 31, height: 31, borderRadius: 16, borderWidth: 2, borderColor: colors.ink, backgroundColor: "#FFE27B", alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 15, fontWeight: "900", color: colors.ink }}>{index + 1}</Text></View>
        <Pressable accessibilityLabel={`${isSlides ? "View" : "Watch"} ${exercise.name}`} onPress={() => openVideo(exercise.id)}>{isSlides && slideUris?.[(exercise.slideIndex ?? 1) - 1] ? <Image source={{ uri: slideUris[(exercise.slideIndex ?? 1) - 1] }} style={{ width: 43, height: 43, borderRadius: 7 }} /> : <VideoThumb uri={isSlides ? null : videoUri} marker={exercise.markerSeconds ?? null} width={43} height={43} />}</Pressable>
        <View style={{ flex: 1, minWidth: 0 }}><Pressable onPress={() => setExpanded(expanded === exercise.id ? null : exercise.id)}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82} style={{ fontSize: 12, fontWeight: "900", color: colors.ink }}>{exercise.name}</Text></Pressable><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}><Text numberOfLines={1} style={{ color: colors.muted, fontSize: 10, flex: 1 }}>{exercise.sets} sets · {exercise.reps} reps</Text><Pressable accessibilityLabel={`Edit ${exercise.name}`} onPress={() => edit(index)} style={{ paddingHorizontal: 5 }}><Text style={{ fontSize: 16, color: colors.ink }}>✎</Text></Pressable><Pressable accessibilityLabel={`Delete ${exercise.name}`} onPress={() => remove(index)} style={{ paddingHorizontal: 5 }}><Text style={{ fontSize: 15, color: "#D63D2A" }}>▤</Text></Pressable><Pressable accessibilityLabel={`Show ${exercise.name} details`} onPress={() => setExpanded(expanded === exercise.id ? null : exercise.id)} style={{ paddingHorizontal: 5 }}><Text style={{ fontSize: 19, color: colors.ink }}>⌄</Text></Pressable></View></View>
      </View>
      {expanded === exercise.id ? <View style={{ marginTop: 9, borderTopWidth: 1, borderColor: colors.track, paddingTop: 8 }}><Text style={{ color: colors.muted, fontSize: 12 }}>{exercise.sets} sets · {exercise.reps} reps · {exercise.restSeconds}s rest</Text>{exercise.notes ? <Text style={{ color: colors.ink, fontSize: 12, marginTop: 4 }}>{exercise.notes}</Text> : null}<Pressable onPress={() => edit(index)} style={{ paddingVertical: 8 }}><Text style={{ color: "#AA7505", fontWeight: "900" }}>Edit details</Text></Pressable></View> : null}
    </View>)}</View>
    <View style={{ marginTop: 13 }}><Button title="＋  Add missing exercise" onPress={() => { beginEditRoutine(); addDraftExercise(); router.push("/edit"); }} /></View>
    <Text style={[textStyles.h2, { marginTop: 22, marginBottom: 8 }]}>Notes</Text><View style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 10, backgroundColor: colors.surface, padding: 12 }}><Text style={{ color: colors.muted, fontSize: 12 }}>No notes saved for this workout.</Text><View style={{ borderTopWidth: 1, borderColor: colors.track, marginTop: 10, paddingTop: 8, flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: colors.muted, fontSize: 11 }}>Rest between sets</Text><Text style={{ color: colors.ink, fontWeight: "800", fontSize: 11 }}>{restLabel}</Text></View></View>
    {data.error ? <Text style={{ color: colors.error, marginTop: 9 }}>{data.error}</Text> : null}
    <Modal transparent visible={menu || restMenu} animationType="fade" onRequestClose={() => { setMenu(false); setRestMenu(false); }}><Pressable onPress={() => { setMenu(false); setRestMenu(false); }} style={{ flex: 1, backgroundColor: "#20212099", justifyContent: "center", padding: 20 }}><View style={{ backgroundColor: colors.canvas, borderWidth: 2, borderColor: colors.ink, borderRadius: 15, padding: 18, gap: 10 }}><Text style={textStyles.h2}>{restMenu ? "Rest time settings" : routine.title}</Text>{restMenu ? [20, 30, 60, 90].map(seconds => <Button key={seconds} title={`${seconds} seconds`} variant="secondary" onPress={() => { void updateRoutineRest(seconds).then(ok => { if (ok) setRestMenu(false); }); }} />) : <><Button title="Edit routine" variant="secondary" onPress={() => { setMenu(false); beginEditRoutine(); router.push("/review"); }} /><Button title="Delete routine" variant="danger" onPress={() => Alert.alert("Delete routine?", `Delete ${routine.title}?`, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => { setMenu(false); void deleteRoutine().then(ok => { if (ok) router.replace("/"); }); } }])} /></>}</View></Pressable></Modal>
  </Screen>;
}
