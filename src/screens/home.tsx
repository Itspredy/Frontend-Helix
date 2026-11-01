import { useRouter } from "expo-router";
import Constants from "expo-constants";
import { Image, Pressable, Text, View } from "react-native";
import { useApp } from "@/state/app";
import { colors, textStyles } from "@/theme";
import { Card, Eyebrow, Screen } from "@/components/ui";
import { Icon } from "@/components/icons";
import { VideoThumb } from "@/components/video-thumb";
import { localVideoUri } from "@/lib/offline-video";
import { localSlideUris } from "@/lib/offline-slides";

export default function HomeScreen() {
  const router = useRouter();
  const { data, selectRoutine, refreshRoutines } = useApp();
  return <Screen bottomNav>
    <View style={{ height: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}><View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Image source={require("../../assets/helix/icon-1024.png")} style={{ width: 28, height: 28, borderRadius: 6 }} /><Text style={{ fontSize: 13, fontWeight: "900", letterSpacing: -0.5, color: colors.ink }}>{Constants.expoConfig?.name ?? "Helix"}</Text></View><Pressable accessibilityLabel="Settings" onPress={() => router.replace("/settings")} style={{ width: 38, height: 38, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" }}><Icon name="settings" size={20} /></Pressable></View>
    <View style={{ marginTop: 4, marginBottom: 22 }}><Text style={[textStyles.h1, { fontSize: 36, lineHeight: 37 }]}>Save lifts.{"\n"}Train anytime.</Text><Text style={[textStyles.muted, { marginTop: 10, marginBottom: 12 }]}>Turn a public workout video or TikTok slideshow into a routine you can use at the gym.</Text></View>
    <Card onPress={() => router.replace("/import")} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: colors.ink, fontSize: 14, fontWeight: "800" }}>⌁  Paste a workout link</Text><Text style={{ color: colors.ink, fontSize: 20, fontWeight: "800" }}>+</Text></Card>
    <Eyebrow>My workouts</Eyebrow>
    {data.loading ? <Text style={textStyles.muted}>Loading workouts…</Text> : null}
    {data.error ? <Card style={{ marginBottom: 12 }}><Text style={{ color: colors.error }}>{data.error}</Text><Pressable onPress={() => { void refreshRoutines(); }}><Text style={{ color: colors.ink, marginTop: 8, fontWeight: "800" }}>Retry</Text></Pressable></Card> : null}
    {!data.loading && !data.routines.length ? <Text style={textStyles.muted}>Paste a workout link to save your first routine.</Text> : null}
    <View style={{ gap: 12 }}>{data.routines.map(item => <Card key={item.id} onPress={() => { selectRoutine(item.id); router.push("/routine"); }} style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
      {item.mediaKind === "slideshow" && localSlideUris(item.id, item.slideCount ?? 0) ? <Image source={{ uri: localSlideUris(item.id, item.slideCount ?? 0)![0] }} style={{ width: 74, height: 70, borderWidth: 2, borderColor: colors.ink, borderRadius: 9 }} /> : localVideoUri(item.id) && item.mediaKind !== "slideshow" ? <VideoThumb uri={localVideoUri(item.id)} marker={0} width={74} height={70} /> : item.thumbnailUrl ? <Image source={{ uri: item.thumbnailUrl }} style={{ width: 74, height: 70, borderWidth: 2, borderColor: colors.ink, borderRadius: 9, backgroundColor: "#E0DBCF" }} /> : <View style={{ width: 74, height: 70, borderWidth: 2, borderColor: colors.ink, borderRadius: 9, backgroundColor: colors.mint, alignItems: "center", justifyContent: "center" }}><Text>{item.mediaKind === "slideshow" ? "▣" : "▶"}</Text></View>}
      <View style={{ flex: 1 }}><Text style={{ color: colors.ink, fontSize: 16, fontWeight: "800" }}>{item.title}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{item.exercises.length} moves{item.estimatedDurationMinutes ? ` · ${item.estimatedDurationMinutes} min` : ""}</Text><Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{item.sourcePlatform ? `From ${item.sourcePlatform}` : "Saved workout"}</Text><Text style={{ color: colors.muted, fontSize: 10, marginTop: 3 }}>{data.downloads[item.id]?.state === "available" ? item.mediaKind === "slideshow" ? "Slides saved offline" : "Video saved offline" : data.downloads[item.id]?.state === "downloading" ? item.mediaKind === "slideshow" ? "Saving slides…" : "Saving video…" : item.mediaKind === "slideshow" ? "Slides not saved offline" : "Video not saved offline"}</Text></View>
      <Text style={{ color: colors.ink, fontSize: 22, fontWeight: "700" }}>›</Text>
    </Card>)}</View>
  </Screen>;
}
