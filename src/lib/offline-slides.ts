import { Directory, File, Paths } from "expo-file-system";
import { Image, Platform } from "react-native";
import { API_BASE_URL, getInstallationId } from "@/lib/api";

const root = () => new Directory(Paths.document, "workout-slides");
const folder = (id: string) => new Directory(root(), id);
const slide = (id: string, index: number) => new File(folder(id), `${index}.jpg`);
const marker = (id: string) => new File(folder(id), "complete.txt");
const validId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export function localSlideUris(id: string, count: number): string[] | null {
  if (Platform.OS === "web" || !validId(id) || !Number.isInteger(count) || count < 1) return null;
  const complete = marker(id);
  if (!complete.exists) return null;
  try { if (complete.textSync().trim() !== String(count)) return null; }
  catch { return null; }
  const files = Array.from({ length: count }, (_, offset) => slide(id, offset + 1));
  return files.every(file => file.exists && (file.size ?? 0) > 100) ? files.map(file => file.uri) : null;
}

export function removeLocalSlides(id: string) {
  if (Platform.OS === "web" || !validId(id)) return;
  const dir = folder(id);
  if (dir.exists) dir.delete();
}

export function removeAllLocalSlides() {
  if (Platform.OS === "web") return;
  const dir = root();
  if (dir.exists) dir.delete();
}

export function cleanupOrphanSlides(validIds: string[]) {
  if (Platform.OS === "web") return;
  const dir = root();
  if (!dir.exists) return;
  const valid = new Set(validIds);
  for (const entry of dir.list()) {
    if (entry instanceof Directory && !valid.has(entry.uri.split("/").filter(Boolean).at(-1) ?? "")) {
      try { entry.delete(); } catch { /* Retry on the next refresh. */ }
    }
  }
}

function verifyImage(uri: string) {
  return new Promise<void>((resolve, reject) => Image.getSize(uri, (width, height) =>
    width > 0 && height > 0 ? resolve() : reject(new Error("A downloaded slide is invalid.")), reject));
}

export async function downloadRoutineSlides(id: string, count: number, onProgress: (percent: number | null) => void, signal?: AbortSignal) {
  if (Platform.OS === "web") throw new Error("Offline slides are available in the iOS and Android app.");
  if (!API_BASE_URL || !validId(id) || !Number.isInteger(count) || count < 1) throw new Error("Slideshow download is not configured.");
  const deviceId = await getInstallationId();
  const manifestResponse = await fetch(`${API_BASE_URL}/routines/${id}/slides`, { headers: { "X-Device-Id": deviceId }, signal });
  if (!manifestResponse.ok) throw new Error(`Could not get slideshow manifest (${manifestResponse.status}).`);
  const manifest = await manifestResponse.json() as { count?: number; slides?: Array<{ index: number }> };
  if (manifest.count !== count || manifest.slides?.length !== count || !manifest.slides.every((item, offset) => item.index === offset + 1)) {
    throw new Error("The source slideshow has changed. Please retry later.");
  }
  const parent = root();
  if (!parent.exists) parent.create({ idempotent: true });
  const dir = folder(id);
  if (!dir.exists) dir.create({ idempotent: true });
  const complete = marker(id);
  if (complete.exists) complete.delete();
  let totalBytes = 0;
  for (let index = 1; index <= count; index += 1) {
    if (signal?.aborted) throw new Error("Slideshow download was interrupted.");
    const target = slide(id, index);
    if (target.exists && (target.size ?? 0) > 100) {
      let valid = true;
      try { await verifyImage(target.uri); } catch { valid = false; target.delete(); }
      if (valid) {
        totalBytes += target.size ?? 0;
        if (totalBytes > 104_857_600) throw new Error("The slideshow is too large for offline storage.");
        onProgress(Math.round(index / count * 100)); continue;
      }
    }
    const partial = new File(dir, `${index}.partial`);
    if (partial.exists) partial.delete();
    try {
      const downloaded = await File.downloadFileAsync(`${API_BASE_URL}/routines/${id}/slides/${index}`, partial, {
        headers: { "X-Device-Id": deviceId }, signal
      });
      if (!downloaded.exists || (downloaded.size ?? 0) < 100) throw new Error(`Slide ${index} did not download completely.`);
      await verifyImage(downloaded.uri);
      totalBytes += downloaded.size ?? 0;
      if (totalBytes > 104_857_600) throw new Error("The slideshow is too large for offline storage.");
      await downloaded.move(target, { overwrite: true });
      onProgress(Math.round(index / count * 100));
    } catch (error) { if (partial.exists) partial.delete(); throw error; }
  }
  complete.write(String(count));
  const verified = localSlideUris(id, count);
  if (!verified) throw new Error("The complete slideshow could not be verified on this phone.");
  return verified;
}
