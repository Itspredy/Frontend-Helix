import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import type { EditableImportDraft, Preferences, WorkoutCompletion, WorkoutSession } from "@/types/workout";
const prefix = "workout-library.";
const deviceIdKey = prefix + "device-id";
export const defaultPreferences: Preferences = { displayName: "Athlete", avatar: "athlete", units: "kg", timerSound: true, haptics: true, theme: "dark" };
export async function getOrCreateDeviceId() {
  const existing = await AsyncStorage.getItem(deviceIdKey);
  if (existing && existing.length >= 16) return existing;
  const next = Crypto.randomUUID();
  await AsyncStorage.setItem(deviceIdKey, next);
  return next;
}
export async function readStored<T>(key: string): Promise<T | null> {
  try { const text = await AsyncStorage.getItem(prefix + key); return text ? JSON.parse(text) as T : null; } catch { return null; }
}
export async function writeStored<T>(key: string, value: T | null) {
  if (value === null) await AsyncStorage.removeItem(prefix + key);
  else await AsyncStorage.setItem(prefix + key, JSON.stringify(value));
}
export const readPreferences = async () => ({ ...defaultPreferences, ...(await readStored<Partial<Preferences>>("preferences")) });
export const savePreferences = (value: Preferences) => writeStored("preferences", value);
export const readImport = () => readStored<{ id: string; sourceUrl: string; clientRequestId: string }>("active-import");
export const saveImport = (value: { id: string; sourceUrl: string; clientRequestId: string } | null) => writeStored("active-import", value);
export const readPendingRequest = () => readStored<{ sourceUrl: string; clientRequestId: string }>("pending-import-request");
export const savePendingRequest = (value: { sourceUrl: string; clientRequestId: string } | null) => writeStored("pending-import-request", value);
export const readDraft = () => readStored<EditableImportDraft>("active-draft");
export const saveDraftLocal = (value: EditableImportDraft | null) => writeStored("active-draft", value);
export const readSession = () => readStored<WorkoutSession>("session");
export const saveSession = (value: WorkoutSession | null) => writeStored("session", value);
export const readPendingCompletion = () => readStored<WorkoutCompletion>("pending-completion");
export const savePendingCompletion = (value: WorkoutCompletion | null) => writeStored("pending-completion", value);
