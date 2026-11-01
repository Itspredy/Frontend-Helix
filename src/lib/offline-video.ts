import { Directory, File, Paths } from "expo-file-system";
import { createVideoPlayer } from "expo-video";
import { Platform } from "react-native";
import { API_BASE_URL, getInstallationId } from "@/lib/api";

export const WEB_OFFLINE_VIDEO_MESSAGE = "Offline video is available in the iOS and Android app.";
const root = () => new Directory(Paths.document, "workout-videos");
const video = (routineId: string) => new File(root(), `${routineId}.mp4`);
const pending = (routineId: string) => new File(root(), `${routineId}.partial`);

async function verifyPlayable(uri: string) {
  const player = createVideoPlayer(uri);
  try {
    if (player.status === "readyToPlay" && player.duration > 0) return;
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => { listener.remove(); reject(new Error("Downloaded video could not be verified.")); }, 10000);
      const listener = player.addListener("statusChange", ({ status }) => {
        if (status === "readyToPlay" || status === "error") {
          clearTimeout(timeout); listener.remove();
          if (status === "readyToPlay" && player.duration > 0) resolve(); else reject(new Error("Downloaded video is not playable."));
        }
      });
      if (player.status === "readyToPlay" || player.status === "error") {
        clearTimeout(timeout); listener.remove();
        if (player.status === "readyToPlay" && player.duration > 0) resolve(); else reject(new Error("Downloaded video is not playable."));
      }
    });
  } finally { player.release(); }
}

export function localVideoUri(routineId: string): string | null {
  if (Platform.OS === "web") return null;
  if (!/^[0-9a-f-]{36}$/i.test(routineId)) return null;
  const file = video(routineId);
  return file.exists && (file.size ?? 0) > 1024 ? file.uri : null;
}

export function removeLocalVideo(routineId: string) {
  if (Platform.OS === "web") return;
  for (const file of [video(routineId), pending(routineId)]) {
    if (file.exists) file.delete();
  }
}

export function removeAllLocalVideos() {
  if (Platform.OS === "web") return;
  const dir = root();
  if (dir.exists) dir.delete();
}

export function cleanupOrphanVideos(validRoutineIds: string[]) {
  if (Platform.OS === "web") return;
  const dir = root();
  if (!dir.exists) return;
  const valid = new Set(validRoutineIds);
  for (const entry of dir.list()) {
    if (!(entry instanceof File)) continue;
    const id = entry.uri.split("/").at(-1)?.replace(/\.(mp4|partial)$/, "");
    if (id && !valid.has(id)) { try { entry.delete(); } catch { /* Retry on a later launch if playback still holds the file. */ } }
  }
}

export async function downloadRoutineVideo(routineId: string, onProgress: (percent: number | null) => void, signal?: AbortSignal) {
  if (Platform.OS === "web") throw new Error(WEB_OFFLINE_VIDEO_MESSAGE);
  if (!API_BASE_URL) throw new Error("Backend URL is not configured.");
  if (!/^[0-9a-f-]{36}$/i.test(routineId)) throw new Error("Invalid workout ID.");
  const dir = root();
  if (!dir.exists) dir.create({ idempotent: true });
  const temp = pending(routineId);
  if (temp.exists) temp.delete();
  const deviceId = await getInstallationId();
  try {
    const downloaded = await File.downloadFileAsync(`${API_BASE_URL}/routines/${routineId}/video`, temp, {
      headers: { "X-Device-Id": deviceId },
      signal,
      onProgress: ({ bytesWritten, totalBytes }) => onProgress(totalBytes > 0 ? Math.min(100, Math.round(bytesWritten / totalBytes * 100)) : null),
    });
    if (!downloaded.exists || (downloaded.size ?? 0) < 1024) throw new Error("The video transfer was incomplete.");
    const permanent = video(routineId);
    await downloaded.move(permanent, { overwrite: true });
    try { await verifyPlayable(permanent.uri); }
    catch (error) { if (permanent.exists) permanent.delete(); throw error; }
    return permanent.uri;
  } catch (error) {
    if (temp.exists) temp.delete();
    throw error;
  }
}
