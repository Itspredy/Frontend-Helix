export const WEB_OFFLINE_VIDEO_MESSAGE = "Offline video is available in the iOS and Android app.";

export function localVideoUri(_routineId: string): string | null {
  return null;
}

export function removeLocalVideo(_routineId: string): void {}
export function removeAllLocalVideos(): void {}

export function cleanupOrphanVideos(_validRoutineIds: string[]): void {}

export async function downloadRoutineVideo(
  _routineId: string,
  _onProgress: (percent: number | null) => void,
  _signal?: AbortSignal,
): Promise<string> {
  throw new Error(WEB_OFFLINE_VIDEO_MESSAGE);
}
