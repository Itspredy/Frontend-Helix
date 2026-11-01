import { configureTimeEvents, seekVideo } from "@/lib/video-controls";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import Slider from "@react-native-community/slider";
import { Image, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Screen, Button, Header, formatTime } from "@/components/ui";
import { VideoThumb } from "@/components/video-thumb";
import { useApp } from "@/state/app";
import { localVideoUri } from "@/lib/offline-video";
import { localSlideUris } from "@/lib/offline-slides";
import { colors, textStyles } from "@/theme";

export default function PlayerScreen() {
  const params = useLocalSearchParams<{ exerciseId?: string; from?: string }>();
  const { activeRoutine } = useApp();
  return activeRoutine?.mediaKind === "slideshow"
    ? <SlidesContent key={JSON.stringify([activeRoutine.id, params.exerciseId, params.from])} params={params} />
    : <PlayerContent key={JSON.stringify([activeRoutine?.id, params.exerciseId, params.from])} params={params} />;
}

function SlidesContent({ params }: { params: { exerciseId?: string; from?: string } }) {
  const { activeRoutine, data, retryVideo, leaveVideoPreview } = useApp();
  const { width } = useWindowDimensions();
  const pageWidth = Math.max(240, width - 40);
  const initial = Math.max(1, activeRoutine?.exercises.find(item => item.id === params.exerciseId)?.slideIndex ?? 1);
  const [index, setIndex] = useState(initial);
  const scroller = useRef<ScrollView>(null);
  const uris = activeRoutine ? localSlideUris(activeRoutine.id, activeRoutine.slideCount ?? 0) : null;
  useEffect(() => () => { if (params.from === "session") leaveVideoPreview(); }, [params.from, leaveVideoPreview]);
  useEffect(() => { if (uris && initial > 1) requestAnimationFrame(() => scroller.current?.scrollTo({ x: (initial - 1) * pageWidth, animated: false })); }, [!!uris, initial, pageWidth]);
  if (!activeRoutine) return <Screen><Header title="Slideshow" /><Text>Workout unavailable.</Text></Screen>;
  const count = activeRoutine.slideCount ?? 0;
  const download = data.downloads[activeRoutine.id];
  const go = (next: number) => { const bounded = Math.max(1, Math.min(count, next)); setIndex(bounded); scroller.current?.scrollTo({ x: (bounded - 1) * pageWidth, animated: true }); };
  return <Screen><Header title="Workout slides" back={params.from === "session" ? "/session" : "/routine"} board />
    <Text style={[textStyles.h2, { marginBottom: 12 }]}>{activeRoutine.title}</Text>
    {uris ? <>
      <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: pageWidth, alignSelf: "center" }}
        onMomentumScrollEnd={event => setIndex(Math.max(1, Math.min(count, Math.round(event.nativeEvent.contentOffset.x / pageWidth) + 1)))}>
        {uris.map((uri, offset) => <Image key={uri} source={{ uri }} resizeMode="contain" style={{ width: pageWidth, height: 420, backgroundColor: colors.ink, borderRadius: 12 }} accessibilityLabel={`Slide ${offset + 1} of ${count}`} />)}
      </ScrollView>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}><Pressable disabled={index <= 1} onPress={() => go(index - 1)}><Text style={{ color: colors.ink, fontWeight: "900", opacity: index <= 1 ? 0.3 : 1 }}>‹ Previous</Text></Pressable><Text style={{ color: colors.ink, fontWeight: "800" }}>{index} / {count}</Text><Pressable disabled={index >= count} onPress={() => go(index + 1)}><Text style={{ color: colors.ink, fontWeight: "900", opacity: index >= count ? 0.3 : 1 }}>Next ›</Text></Pressable></View>
      <Text style={[textStyles.h2, { marginTop: 20 }]}>Exercises in this post</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 12 }}>{activeRoutine.exercises.map(exercise => <Pressable key={exercise.id} onPress={() => go(exercise.slideIndex ?? 1)} style={{ borderWidth: 2, borderColor: colors.ink, backgroundColor: exercise.slideIndex === index ? colors.yellow : colors.surface, borderRadius: 8, padding: 9 }}><Text style={{ color: colors.ink, fontWeight: "800" }}>{exercise.name}{exercise.slideIndex ? ` · slide ${exercise.slideIndex}` : ""}</Text></Pressable>)}</ScrollView>
    </> : <View style={{ gap: 12, padding: 15, borderWidth: 2, borderColor: colors.ink, borderRadius: 12, backgroundColor: colors.surface }}><Text style={textStyles.body}>{download?.state === "downloading" ? `Saving slides on this phone${download.progress === null ? "…" : ` · ${download.progress}%`}` : download?.error ?? "Slides are not available offline yet."}</Text>{Platform.OS !== "web" ? <Button title="Retry slide download" onPress={() => { void retryVideo(activeRoutine.id); }} disabled={download?.state === "downloading"} /> : null}</View>}
  </Screen>;
}
function PlayerContent({ params }: { params: { exerciseId?: string; from?: string } }) {
  const { activeRoutine, data, retryVideo, updateMarker, leaveVideoPreview } = useApp();
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(params.exerciseId ?? null);
  const [busy, setBusy] = useState(false);
  const uri = activeRoutine ? localVideoUri(activeRoutine.id) : null;
  const player = useVideoPlayer(uri);
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });
  const [position, setPosition] = useState(0);
  useEffect(() => { configureTimeEvents(player); const listener = player.addListener("timeUpdate", event => setPosition(event.currentTime)); return () => listener.remove(); }, [player]);
  const initialMarker = activeRoutine?.exercises.find(e => e.id === params.exerciseId)?.markerSeconds ?? 0;
  useEffect(() => { const listener = player.addListener("sourceLoad", () => seekVideo(player, initialMarker)); if (player.status === "readyToPlay") seekVideo(player, initialMarker); return () => listener.remove(); }, [player, initialMarker]);
  useEffect(() => () => { if (params.from === "session") leaveVideoPreview(); }, [params.from, leaveVideoPreview]);
  const selected = useMemo(() => activeRoutine?.exercises.find(e => e.id === selectedId) ?? null, [activeRoutine, selectedId]);
  const duration = player.duration || activeRoutine?.videoDurationSeconds || 0;
  const seek = (seconds: number) => { const position = Math.max(0, Math.min(duration, seconds)); seekVideo(player, position); setPosition(position); };
  const mark = async (value: number | null) => { if (!activeRoutine || !selected) return; setBusy(true); setError(""); try { await updateMarker(activeRoutine.id, selected.id, value); } catch (e) { setError(e instanceof Error ? e.message : "Marker could not be saved."); } finally { setBusy(false); } };
  if (!activeRoutine) return <Screen><Header title="Video" /><Text>Workout unavailable.</Text></Screen>;
  const download = data.downloads[activeRoutine.id];
  return <Screen><Header title="Workout video" back={params.from === "session" ? "/session" : "/routine"} board />
    <Text style={[textStyles.h2, { marginBottom: 12 }]}>{activeRoutine.title}</Text>
    {uri ? <>
      <VideoView player={player} style={{ width: "100%", aspectRatio: 9 / 16, maxHeight: 410, backgroundColor: colors.ink, borderRadius: 12 }} nativeControls={false} contentFit="contain" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 }}><Pressable onPress={() => isPlaying ? player.pause() : player.play()} style={{ borderWidth: 2, borderColor: colors.ink, borderRadius: 8, backgroundColor: colors.yellow, paddingHorizontal: 16, paddingVertical: 8 }}><Text style={{ fontWeight: "900" }}>{isPlaying ? "Pause" : "Play"}</Text></Pressable><Text style={{ color: colors.ink, fontWeight: "800" }}>{formatTime(Math.floor(position))} / {formatTime(Math.floor(duration))}</Text></View>
      <Slider minimumValue={0} maximumValue={Math.max(1, duration)} value={position} onSlidingComplete={seek} minimumTrackTintColor={colors.yellow} maximumTrackTintColor={colors.track} thumbTintColor={colors.ink} />
      <Text style={[textStyles.h2, { marginTop: 10 }]}>Exercise moments</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 12 }}>{activeRoutine.exercises.map((exercise, index) => <Pressable key={exercise.id} onPress={() => { setSelectedId(exercise.id); seek(exercise.markerSeconds ?? 0); }} style={{ width: 98, borderWidth: selectedId === exercise.id ? 3 : 2, borderColor: colors.ink, backgroundColor: colors.surface, borderRadius: 9, padding: 5 }}><VideoThumb uri={uri} marker={exercise.markerSeconds ?? null} width={84} height={75} /><Text numberOfLines={2} style={{ color: colors.ink, fontWeight: "800", fontSize: 11, marginTop: 5 }}>{index + 1}. {exercise.name}</Text></Pressable>)}</ScrollView>
      {selected ? <View style={{ marginTop: 8, gap: 9 }}><Text style={{ color: colors.ink, fontWeight: "800" }}>{selected.name} · {selected.markerSeconds === null || selected.markerSeconds === undefined ? "Marker unset" : formatTime(Math.floor(selected.markerSeconds))}</Text><Button title={busy ? "Saving…" : "Mark exercise at current time"} onPress={() => { void mark(position); }} disabled={busy} /><Button title="Clear marker" variant="secondary" onPress={() => { void mark(null); }} disabled={busy || selected.markerSeconds == null} /></View> : null}
    </> : <View style={{ gap: 12, padding: 15, borderWidth: 2, borderColor: colors.ink, borderRadius: 12, backgroundColor: colors.surface }}><Text style={textStyles.body}>{download?.state === "downloading" ? `Saving video on this phone${download.progress === null ? "…" : ` · ${download.progress}%`}` : download?.error ?? "This video is not available offline yet."}</Text>{Platform.OS !== "web" ? <Button title="Retry video download" onPress={() => { void retryVideo(activeRoutine.id); }} disabled={download?.state === "downloading"} /> : null}</View>}
    {error ? <Text style={{ color: colors.error, marginTop: 9 }}>{error}</Text> : null}
  </Screen>;
}
