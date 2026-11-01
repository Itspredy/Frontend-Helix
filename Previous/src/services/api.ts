import type { ImportJob, ProfileSummary, Routine, RoutineDraft, WorkoutCompletion, WorkoutLog } from "@/types/workout";
export const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); this.name = "ApiError"; }
}
let currentDeviceId: string | null = null;
export function setApiDeviceId(id: string) { currentDeviceId = id; }
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!currentDeviceId) throw new ApiError("App identity is not ready yet.", 0, "DEVICE_NOT_READY");
  let response: Response;
  try {
    response = await fetch(apiBaseUrl + path, {
      ...init, headers: { "Content-Type": "application/json", "X-Device-Id": currentDeviceId, ...init.headers }
    });
  } catch { throw new ApiError("Cannot connect to the workout service. Check your connection and retry.", 0, "NETWORK_ERROR"); }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data?.error?.message ?? `Request failed (${response.status}).`, response.status, data?.error?.code);
  }
  return response.status === 204 ? undefined as T : response.json();
}
export const createImport = (sourceUrl: string, clientRequestId: string) =>
  request<{ importId: string; status: string }>("/imports", { method: "POST", body: JSON.stringify({ sourceUrl, clientRequestId }) });
export const getImport = (id: string) => request<ImportJob>(`/imports/${id}`);
export const acceptImport = (id: string, draft: RoutineDraft) =>
  request<Routine>(`/imports/${id}/accept`, { method: "POST", body: JSON.stringify(draft) });
export const getRoutines = () => request<Routine[]>("/routines");
export const getRoutine = (id: string) => request<Routine>(`/routines/${id}`);
export const updateRoutine = (id: string, draft: RoutineDraft) =>
  request<Routine>(`/routines/${id}`, { method: "PATCH", body: JSON.stringify(draft) });
export const deleteRoutine = (id: string) => request<void>(`/routines/${id}`, { method: "DELETE" });
export const createWorkoutLog = (completion: WorkoutCompletion) =>
  request<WorkoutLog>("/workout-logs", { method: "POST", body: JSON.stringify(completion) });
export const getWorkoutLogs = (cursor?: string) =>
  request<{ items: WorkoutLog[]; nextCursor: string | null }>(`/workout-logs?limit=20${cursor ? `&cursor=${cursor}` : ""}`);
export const getProfileSummary = (timeZone: string) =>
  request<ProfileSummary>(`/profile/summary?timeZone=${encodeURIComponent(timeZone)}`);
