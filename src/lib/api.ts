import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { Platform } from "react-native";

// Set EXPO_PUBLIC_API_URL to the production API before a release build.
const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim() ?? "";
export const API_BASE_URL = configuredUrl && !configuredUrl.includes("[BACKEND_BASE_URL]") ? configuredUrl.replace(/\/$/, "") : "";
const ID_KEY = "repcut.installation-id.v1";
let installationId: string | null = null;
let installationIdRequest: Promise<string> | null = null;

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

export function getInstallationId(): Promise<string> {
  if (installationId) return Promise.resolve(installationId);
  if (!installationIdRequest) {
    installationIdRequest = (async () => {
      const stored = Platform.OS === "web" ? await AsyncStorage.getItem(ID_KEY) : await SecureStore.getItemAsync(ID_KEY);
      if (stored) return stored;
      const created = Crypto.randomUUID();
      if (Platform.OS === "web") await AsyncStorage.setItem(ID_KEY, created);
      else await SecureStore.setItemAsync(ID_KEY, created);
      return created;
    })().then(id => { installationId = id; return id; }).finally(() => { installationIdRequest = null; });
  }
  return installationIdRequest;
}

export async function clearInstallationId() {
  if (Platform.OS === "web") await AsyncStorage.removeItem(ID_KEY);
  else await SecureStore.deleteItemAsync(ID_KEY);
  installationId = null;
  installationIdRequest = null;
}

export async function api<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal; expectedStatus?: number } = {}): Promise<T> {
  if (!API_BASE_URL) throw new ApiError("Connect the production backend URL to use this app.", 0, "API_NOT_CONFIGURED");
  const deviceId = await getInstallationId();
  let response: Response;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const relayAbort = () => controller.abort();
  if (options.signal?.aborted) controller.abort();
  options.signal?.addEventListener("abort", relayAbort, { once: true });
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET", signal: controller.signal,
      headers: { "X-Device-Id": deviceId, ...(options.body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError("Could not connect. Check your connection and try again.", 0, "NETWORK_ERROR");
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", relayAbort);
  }
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(payload?.error?.message ?? payload?.message ?? payload?.errorMessage ?? `Request failed (${response.status}).`, response.status, payload?.error?.code ?? payload?.code ?? payload?.errorCode);
  if (options.expectedStatus !== undefined && response.status !== options.expectedStatus) throw new ApiError("Unexpected server response. Please retry to recover your request.", response.status, "UNEXPECTED_RESPONSE");
  return payload as T;
}
