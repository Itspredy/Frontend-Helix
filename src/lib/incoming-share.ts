import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SharePayload } from "expo-sharing";

const PENDING_SHARE_KEY = "repcut.pending-instagram-share.v1";

export function instagramUrlFromPayloads(payloads: readonly SharePayload[]): string | null {
  for (const payload of payloads) {
    if (payload.shareType !== "url" && payload.shareType !== "text") continue;
    for (const match of payload.value.match(/https:\/\/[^\s<>"']+/gi) ?? []) {
      try {
        const url = new URL(match.replace(/[)\].,!?;:]+$/g, ""));
        const host = url.hostname.toLowerCase();
        if (host === "instagram.com" || host.endsWith(".instagram.com")) return url.toString();
      } catch { /* Ignore other text in the shared message. */ }
    }
  }
  return null;
}

export const getPendingInstagramShare = () => AsyncStorage.getItem(PENDING_SHARE_KEY);
export const savePendingInstagramShare = (url: string) => AsyncStorage.setItem(PENDING_SHARE_KEY, url);
export const clearPendingInstagramShare = () => AsyncStorage.removeItem(PENDING_SHARE_KEY);
