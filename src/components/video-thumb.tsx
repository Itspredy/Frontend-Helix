import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { useVideoPlayer } from "expo-video";
import type { VideoThumbnail } from "expo-video";
import { Text, View } from "react-native";
import { colors } from "@/theme";

type VideoThumbProps = { uri: string | null; marker: number | null; width: number; height: number };
export function VideoThumb(props: VideoThumbProps) {
  return <ThumbnailContent key={JSON.stringify([props.uri, props.marker])} {...props} />;
}
function ThumbnailContent({ uri, marker, width, height }: VideoThumbProps) {
  const player = useVideoPlayer(uri);
  const [thumbnail, setThumbnail] = useState<VideoThumbnail | null>(null);
  useEffect(() => {
    if (!uri || marker === null) return;
    let active = true;
    const generate = async () => {
      try { const [still] = await player.generateThumbnailsAsync(Math.max(0, marker)); if (active) setThumbnail(still ?? null); }
      catch { if (active) setThumbnail(null); }
    };
    const listener = player.addListener("sourceLoad", () => { void generate(); });
    if (player.status === "readyToPlay") void generate();
    return () => { active = false; listener.remove(); };
  }, [uri, marker, player]);
  return <View style={{ width, height, borderWidth: 2, borderColor: colors.ink, borderRadius: 8, overflow: "hidden", backgroundColor: colors.track, alignItems: "center", justifyContent: "center" }}>
    {thumbnail ? <Image source={thumbnail} style={{ width: "100%", height: "100%" }} contentFit="cover" /> : <Text style={{ color: colors.muted, fontSize: 11, textAlign: "center" }}>{!uri ? "Saving video" : marker === null ? "No marker" : "Loading"}</Text>}
  </View>;
}
