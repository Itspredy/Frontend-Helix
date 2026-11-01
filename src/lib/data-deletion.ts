import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearInstallationId } from "@/lib/api";
import { cancelAllRepCutReminders } from "@/lib/notifications";
import { removeAllLocalVideos } from "@/lib/offline-video";
import { removeAllLocalSlides } from "@/lib/offline-slides";

const PENDING_KEY = "repcut.data-deletion-pending.v1";
const LOCAL_KEYS = [
  "repcut.production.v1",
  "repcut.onboarding.v1",
  "repcut.import-processing-consent.v1",
  "repcut.pending-instagram-share.v1",
];

export async function hasPendingDataDeletion() {
  return (await AsyncStorage.getItem(PENDING_KEY)) !== null;
}

export async function finishDataDeletion() {
  if (!(await hasPendingDataDeletion())) return;
  // Legacy pending markers also finish locally without contacting the backend.
  await cancelAllRepCutReminders();
  removeAllLocalVideos();
  removeAllLocalSlides();
  await AsyncStorage.multiRemove(LOCAL_KEYS);
  await clearInstallationId();
  await AsyncStorage.removeItem(PENDING_KEY);
}

export async function deleteInstallationData() {
  await AsyncStorage.setItem(PENDING_KEY, "local-requested");
  await finishDataDeletion();
}
