import type { VideoPlayer } from "expo-video";

// VideoPlayer is an imperative native handle; keep its commands outside React state logic.
export function configureTimeEvents(player: VideoPlayer): void { player.timeUpdateEventInterval = 0.25; }
export function seekVideo(player: VideoPlayer, seconds: number): void { player.currentTime = seconds; }
