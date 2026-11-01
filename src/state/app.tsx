import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import type { PropsWithChildren } from "react";
import type { AppData, Draft, Exercise, Preferences, Routine, WorkoutCompletion } from "@/types/model";
import * as Crypto from "expo-crypto";
import { activeSetKey, completeSessionSet, exerciseError } from "@/lib/workout-validation";
import type { SetInput } from "@/lib/workout-validation";
import { ImportAttemptGuard, shouldResetImportRequest } from "@/lib/import-attempt";
import { api, ApiError } from "@/lib/api";
import { WEB_OFFLINE_VIDEO_MESSAGE, cleanupOrphanVideos, downloadRoutineVideo, localVideoUri, removeLocalVideo } from "@/lib/offline-video";
import { cleanupOrphanSlides, downloadRoutineSlides, localSlideUris, removeLocalSlides } from "@/lib/offline-slides";

const STORAGE_KEY = "repcut.production.v1";
const now = () => new Date().toISOString();
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const exercise = (name: string, sets: number, reps: string): Exercise => ({ id: uid(), name, sets, reps, restSeconds: 60, equipment: [], muscleGroup: "", notes: "", markerSeconds: null });
const initialData = (): AppData => ({ routines: [], activeRoutineId: null, sourceUrl: "", draft: null, importId: null, clientRequestId: null, importStage: null, downloads: {}, session: null, completions: [], preferences: { units: "kg", rest: 60, sound: false }, loading: true, error: null });
type BackendRoutine = Routine & { source?: { platform: string | null; thumbnailUrl: string | null } };
const normalize = (r: BackendRoutine): Routine => ({ ...r, mediaKind: r.mediaKind ?? "video", estimatedDurationMinutes: r.estimatedDurationMinutes ?? 0, sourcePlatform: r.source?.platform ?? null, thumbnailUrl: r.source?.thumbnailUrl ?? null, exercises: r.exercises.map(e => ({ ...e, sets: e.sets ?? (r.mediaKind === "slideshow" ? 0 : 1), reps: e.reps ?? "", restSeconds: e.restSeconds ?? (r.mediaKind === "slideshow" ? -1 : 60), equipment: e.equipment ?? [], muscleGroup: e.muscleGroup ?? "", notes: e.notes ?? "", markerSeconds: e.markerSeconds ?? null, slideIndex: e.slideIndex ?? null })) });
const message = (e: unknown) => e instanceof Error ? e.message : "Something went wrong. Try again.";
const videoMessage = (e: unknown) => {
  const raw = message(e);
  if (/\b409\b/.test(raw)) return "The original media is unavailable or has changed. Try again later.";
  if (/\b429\b/.test(raw)) return "Download limit reached. Wait a minute and retry.";
  if (/no space|storage|disk full/i.test(raw)) return "Not enough phone storage. Free space and retry.";
  return raw;
};
const draftBody = (r: Routine) => {
  const error = r.exercises.map(exerciseError).find(Boolean);
  if (error) throw new Error(error);
  return ({ title: r.title.trim(), estimatedDurationMinutes: r.estimatedDurationMinutes || undefined, exercises: r.exercises.map(({ name, sets, reps, restSeconds, equipment, muscleGroup, notes, markerSeconds, slideIndex }) => ({ name: name.trim(), sets, reps, restSeconds, equipment, muscleGroup, notes, markerSeconds: r.mediaKind === "slideshow" ? null : markerSeconds, slideIndex: r.mediaKind === "slideshow" ? slideIndex : null })) });
};

type AppContextValue = {
  data: AppData;
  hydrated: boolean;
  importSubmitting: boolean;
  activeRoutine: Routine | null;
  refreshRoutines: () => Promise<void>;
  setSourceUrl: (value: string) => void;
  startImport: (sourceUrlOverride?: string) => Promise<string | null>;
  pollImport: () => Promise<"review" | "failed" | "waiting">;
  selectRoutine: (id: string) => void;
  beginEditRoutine: () => void;
  updateDraftTitle: (title: string) => void;
  selectDraftExercise: (index: number) => void;
  addDraftExercise: () => void;
  updateDraftExercise: (exercise: Exercise) => void;
  deleteDraftExercise: () => void;
  moveDraftExercise: (from: number, to: number) => void;
  saveDraft: () => Promise<boolean>;
  deleteRoutine: () => Promise<boolean>;
  deleteExercise: (index: number) => Promise<boolean>;
  updateRoutineRest: (seconds: number) => Promise<boolean>;
  retryVideo: (id: string, routineOverride?: Routine) => Promise<void>;
  updateMarker: (routineId: string, exerciseId: string, markerSeconds: number | null) => Promise<void>;
  startWorkout: () => void;
  completeSet: (expectedSet: string) => string | null;
  updateSetInput: (input: SetInput) => void;
  setElapsed: () => number;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  enterVideoPreview: () => void;
  leaveVideoPreview: () => void;
  skipExercise: () => "complete" | "session";
  addRest: () => void;
  nextExercise: () => "complete" | "session";
  setWorkoutNote: (note: string) => void;
  saveWorkout: () => Promise<boolean>;
  discardWorkout: () => void;
  setPreferences: (preferences: Preferences) => void;
};
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [data, setData] = useState<AppData>(initialData);
  const [hydrated, setHydrated] = useState(false);
  const interruptedDownloads = useRef<string[]>([]);
  const lastDownloadRetry = useRef<Record<string, number>>({});
  const downloadInFlight = useRef(new Set<string>());
  const downloadControllers = useRef(new Map<string, AbortController>());
  const saveInFlight = useRef(false);
  const completionInFlight = useRef(false);
  const importGuard = useRef(new ImportAttemptGuard());
  const [importSubmitting, setImportSubmitting] = useState(false);
  const completedSetKey = useRef<string | null>(null);
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY).then(value => {
      if (mounted && value) {
        try {
          const stored = JSON.parse(value) as Partial<AppData>;
          const hasLocal = (id: string) => {
            const routine = stored.routines?.find(item => item.id === id);
            return routine?.mediaKind === "slideshow" ? !!localSlideUris(id, routine.slideCount ?? 0) : !!localVideoUri(id);
          };
          interruptedDownloads.current = Object.entries(stored.downloads ?? {}).filter(([id, status]) => status.state === "downloading" && !hasLocal(id)).map(([id]) => id);
          setData({ ...initialData(), ...stored, downloads: Object.fromEntries(Object.entries(stored.downloads ?? {}).map(([id]) => [id, hasLocal(id) ? { state: "available", progress: 100 } : { state: "failed", progress: null, error: Platform.OS === "web" ? WEB_OFFLINE_VIDEO_MESSAGE : "Download interrupted. Retry to save offline." }])), preferences: { ...initialData().preferences, ...stored.preferences } });
        } catch { /* The empty state remains available if storage is corrupt. */ }
      }
    }).catch(() => { /* Show a connection error rather than sample data. */ }).finally(() => { if (mounted) setHydrated(true); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => { if (hydrated) void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data, hydrated]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") return;
      setData(prev => prev.session && !prev.session.pausedAt && !prev.session.restUntil && !prev.session.finishedAt
        ? { ...prev, session: { ...prev.session, pausedAt: Date.now() } }
        : prev);
    });
    return () => subscription.remove();
  }, []);
  const refreshRoutines = useCallback(async () => {
    setData(prev => ({ ...prev, loading: true, error: null }));
    try {
      const routines = (await api<BackendRoutine[]>("/routines")).map(normalize);
      cleanupOrphanVideos(routines.map(r => r.id));
      cleanupOrphanSlides(routines.map(r => r.id));
      setData(prev => ({ ...prev, routines, loading: false, downloads: Object.fromEntries(routines.map(r => [r.id, (r.mediaKind === "slideshow" ? localSlideUris(r.id, r.slideCount ?? 0) : localVideoUri(r.id)) ? { state: "available" as const, progress: 100 } : Platform.OS === "web" ? { state: "failed" as const, progress: null, error: WEB_OFFLINE_VIDEO_MESSAGE } : prev.downloads[r.id] ?? { state: "failed" as const, progress: null, error: r.mediaKind === "slideshow" ? "Slides are not saved on this phone." : "Video is not saved on this phone." }])) }));
    } catch (e) { setData(prev => ({ ...prev, loading: false, error: message(e) })); }
  }, []);
  useEffect(() => { if (hydrated) void refreshRoutines(); }, [hydrated, refreshRoutines]);
  const activeRoutine = useMemo(() => data.routines.find(item => item.id === data.activeRoutineId) ?? null, [data.activeRoutineId, data.routines]);
  const setSourceUrl = useCallback((sourceUrl: string) => {
    if (importGuard.current.busy) return;
    importGuard.current.changeSource();
    setData(prev => ({ ...prev, sourceUrl, clientRequestId: sourceUrl === prev.sourceUrl ? prev.clientRequestId : null, importId: sourceUrl === prev.sourceUrl ? prev.importId : null }));
  }, []);
  const startImport = useCallback(async (sourceUrlOverride?: string) => {
    const sourceUrl = (sourceUrlOverride ?? data.sourceUrl).trim();
    if (!/^https:\/\//i.test(sourceUrl)) return "Paste a public HTTPS workout link.";
    if (importGuard.current.busy) return "An import is already starting. Please wait.";
    const sharedNewSource = sourceUrlOverride !== undefined && sourceUrl !== data.sourceUrl.trim();
    if (sharedNewSource) {
      importGuard.current.changeSource();
      setData(prev => ({ ...prev, sourceUrl, clientRequestId: null, importId: null, importStage: null, error: null }));
    }
    const token = importGuard.current.begin();
    if (token === null) return "An import is already starting. Please wait.";
    const current = () => importGuard.current.isCurrent(token);
    setImportSubmitting(true);
    try {
      const link = await api<{ canImport: boolean; message: string; normalizedUrl: string }>("/links/identify", { method: "POST", body: { sourceUrl } });
      if (!current()) return "The link changed. Please try again.";
      if (!link.canImport) return link.message;
      const clientRequestId = sharedNewSource ? Crypto.randomUUID() : data.clientRequestId ?? Crypto.randomUUID();
      setData(prev => prev.sourceUrl.trim() === sourceUrl ? { ...prev, clientRequestId } : prev);
      const result = await api<{ importId: string }>("/imports", { method: "POST", body: { sourceUrl: link.normalizedUrl, clientRequestId }, expectedStatus: 202 });
      if (!current()) return "The link changed. Please try again.";
      setData(prev => prev.sourceUrl.trim() === sourceUrl ? { ...prev, importId: result.importId, importStage: "CREATED", error: null } : prev);
      return null;
    } catch (e) {
      if (current() && e instanceof ApiError && shouldResetImportRequest(e.code)) {
        setData(prev => prev.sourceUrl.trim() === sourceUrl ? { ...prev, clientRequestId: null, importId: null } : prev);
      }
      return message(e);
    } finally { importGuard.current.finish(token); setImportSubmitting(false); }
  }, [data.sourceUrl, data.clientRequestId]);
  const pollImport = useCallback(async () => {
    if (!data.importId) return "failed" as const;
    try {
      const job = await api<{ status: string; stage?: string; errorMessage?: string; sourceUrl: string; sourcePlatform?: string; mediaKind?: "video" | "slideshow"; slideCount?: number | null; draft?: { routineJson: { title: string; estimatedDurationMinutes?: number; exercises: Exercise[] } } }>(`/imports/${data.importId}`);
      setData(prev => ({ ...prev, importStage: job.stage ?? job.status }));
      if (job.status === "FAILED") { setData(prev => ({ ...prev, error: job.errorMessage ?? "Import failed.", clientRequestId: null, importId: null })); return "failed" as const; }
      if (job.status === "NEEDS_REVIEW" && job.draft) {
        const draft: Draft = { kind: "import", importId: data.importId, editIndex: 0, routine: { id: uid(), title: job.draft.routineJson.title, estimatedDurationMinutes: job.draft.routineJson.estimatedDurationMinutes ?? (job.mediaKind === "slideshow" ? 0 : 15), sourceUrl: job.sourceUrl, sourcePlatform: job.sourcePlatform ?? null, mediaKind: job.mediaKind ?? "video", slideCount: job.slideCount ?? null, exercises: job.draft.routineJson.exercises.map(e => ({ ...exercise("", job.mediaKind === "slideshow" ? 0 : 1, ""), ...(job.mediaKind === "slideshow" ? { restSeconds: -1 } : {}), ...e, id: uid() })), createdAt: now(), updatedAt: now() } };
        setData(prev => ({ ...prev, draft, error: null })); return "review" as const;
      }
      return "waiting" as const;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return "failed" as const; }
  }, [data.importId]);
  const selectRoutine = useCallback((id: string) => setData(prev => ({ ...prev, activeRoutineId: id })), []);
  const beginEditRoutine = useCallback(() => setData(prev => {
    const selected = prev.routines.find(item => item.id === prev.activeRoutineId);
    return selected ? { ...prev, draft: { kind: "edit", routine: JSON.parse(JSON.stringify(selected)) as Routine, editIndex: 0 } } : prev;
  }), []);
  const updateDraftTitle = useCallback((title: string) => setData(prev => prev.draft ? { ...prev, draft: { ...prev.draft, routine: { ...prev.draft.routine, title } } } : prev), []);
  const selectDraftExercise = useCallback((editIndex: number) => setData(prev => prev.draft ? { ...prev, draft: { ...prev.draft, editIndex } } : prev), []);
  const addDraftExercise = useCallback(() => setData(prev => {
    if (!prev.draft) return prev;
    const exercises = [...prev.draft.routine.exercises, { ...exercise("New exercise", 3, "8–12"), restSeconds: prev.preferences.rest }];
    return { ...prev, draft: { ...prev.draft, editIndex: exercises.length - 1, routine: { ...prev.draft.routine, exercises } } };
  }), []);
  const updateDraftExercise = useCallback((updated: Exercise) => setData(prev => {
    if (!prev.draft) return prev;
    const exercises = prev.draft.routine.exercises.map((item, index) => index === prev.draft?.editIndex ? updated : item);
    return { ...prev, draft: { ...prev.draft, routine: { ...prev.draft.routine, exercises } } };
  }), []);
  const deleteDraftExercise = useCallback(() => setData(prev => {
    if (!prev.draft) return prev;
    if (prev.draft.routine.exercises.length <= 1) return prev;
    const exercises = prev.draft.routine.exercises.filter((_, index) => index !== prev.draft?.editIndex);
    return { ...prev, draft: { ...prev.draft, editIndex: Math.max(0, prev.draft.editIndex - 1), routine: { ...prev.draft.routine, exercises } } };
  }), []);
  const moveDraftExercise = useCallback((from: number, to: number) => setData(prev => {
    if (!prev.draft || from < 0 || to < 0 || from >= prev.draft.routine.exercises.length || to >= prev.draft.routine.exercises.length) return prev;
    const exercises = [...prev.draft.routine.exercises];
    exercises.splice(to, 0, exercises.splice(from, 1)[0]);
    return { ...prev, draft: { ...prev.draft, routine: { ...prev.draft.routine, exercises }, editIndex: to } };
  }), []);
  const retryVideo = useCallback(async (id: string, routineOverride?: Routine) => {
    if (downloadInFlight.current.has(id)) return;
    downloadInFlight.current.add(id);
    const controller = new AbortController();
    downloadControllers.current.set(id, controller);
    setData(prev => ({ ...prev, downloads: { ...prev.downloads, [id]: { state: "downloading", progress: 0 } } }));
    try {
      const routine = routineOverride ?? data.routines.find(item => item.id === id);
      const progress = (value: number | null) => setData(prev => ({ ...prev, downloads: { ...prev.downloads, [id]: { state: "downloading", progress: value } } }));
      if (routine?.mediaKind === "slideshow") await downloadRoutineSlides(id, routine.slideCount ?? 0, progress, controller.signal);
      else await downloadRoutineVideo(id, progress, controller.signal);
      setData(prev => prev.routines.some(r => r.id === id) ? ({ ...prev, downloads: { ...prev.downloads, [id]: { state: "available", progress: 100 } } }) : prev);
    } catch (e) { setData(prev => prev.routines.some(r => r.id === id) ? ({ ...prev, downloads: { ...prev.downloads, [id]: { state: "failed", progress: null, error: videoMessage(e) } } }) : prev); }
    finally { downloadInFlight.current.delete(id); downloadControllers.current.delete(id); }
  }, [data.routines]);
  useEffect(() => {
    if (!hydrated) return;
    const resume = () => {
      if (AppState.currentState !== "active") return;
      for (const id of interruptedDownloads.current) {
        const routine = data.routines.find(item => item.id === id);
        if (routine?.mediaKind === "slideshow" ? localSlideUris(id, routine.slideCount ?? 0) : localVideoUri(id)) continue;
        if (Date.now() - (lastDownloadRetry.current[id] ?? 0) < 60000) continue;
        lastDownloadRetry.current[id] = Date.now();
        void retryVideo(id);
      }
    };
    resume();
    const subscription = AppState.addEventListener("change", state => { if (state === "active") resume(); });
    const interval = setInterval(resume, 60000);
    return () => { subscription.remove(); clearInterval(interval); };
  }, [hydrated, retryVideo, data.routines]);
  const saveDraft = useCallback(async () => {
    const draft = data.draft;
    if (!draft?.routine.title.trim() || !draft.routine.exercises.length || draft.routine.exercises.some(item => !item.name.trim())) return false;
    const validationError = draft.routine.exercises.map(exerciseError).find(Boolean);
    if (validationError) { setData(prev => ({ ...prev, error: validationError })); return false; }
    if (saveInFlight.current) return false;
    saveInFlight.current = true;
    try {
      const path = draft.kind === "import" ? `/imports/${draft.importId}/accept` : `/routines/${draft.routine.id}`;
      const saved = normalize(await api<BackendRoutine>(path, { method: draft.kind === "import" ? "POST" : "PATCH", body: draftBody(draft.routine) }));
      setData(prev => ({ ...prev, routines: [saved, ...prev.routines.filter(item => item.id !== saved.id)], activeRoutineId: saved.id, draft: null, importId: null, clientRequestId: null, importStage: null, error: null }));
      if (draft.kind === "import") void retryVideo(saved.id, saved);
      return true;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return false; }
    finally { saveInFlight.current = false; }
  }, [data.draft, retryVideo]);
  const deleteRoutine = useCallback(async () => {
    if (!data.activeRoutineId) return false;
    const id = data.activeRoutineId;
    try {
      await api(`/routines/${id}`, { method: "DELETE" });
      downloadControllers.current.get(id)?.abort();
      interruptedDownloads.current = interruptedDownloads.current.filter(value => value !== id);
      setData(prev => { const downloads = { ...prev.downloads }; delete downloads[id]; return { ...prev, downloads, routines: prev.routines.filter(item => item.id !== id), activeRoutineId: null, draft: null, session: prev.session?.routineId === id ? null : prev.session }; });
      setTimeout(() => { try { removeLocalVideo(id); } catch { /* Reconciled on the next successful refresh. */ } }, 500);
      setTimeout(() => { try { removeLocalSlides(id); } catch { /* Reconciled on the next successful refresh. */ } }, 500);
      return true;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return false; }
  }, [data.activeRoutineId]);
  const deleteExercise = useCallback(async (index: number) => {
    if (!activeRoutine || activeRoutine.exercises.length < 2) return false;
    try {
      const saved = normalize(await api<BackendRoutine>(`/routines/${activeRoutine.id}`, { method: "PATCH", body: draftBody({ ...activeRoutine, exercises: activeRoutine.exercises.filter((_, i) => i !== index) }) }));
      setData(prev => ({ ...prev, routines: prev.routines.map(r => r.id === saved.id ? saved : r), error: null }));
      return true;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return false; }
  }, [activeRoutine]);
  const updateRoutineRest = useCallback(async (seconds: number) => {
    if (!activeRoutine) return false;
    try {
      const saved = normalize(await api<BackendRoutine>(`/routines/${activeRoutine.id}`, { method: "PATCH", body: draftBody({ ...activeRoutine, exercises: activeRoutine.exercises.map(e => ({ ...e, restSeconds: seconds })) }) }));
      setData(prev => ({ ...prev, routines: prev.routines.map(r => r.id === saved.id ? saved : r), preferences: { ...prev.preferences, rest: seconds }, error: null }));
      return true;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return false; }
  }, [activeRoutine]);
  const updateMarker = useCallback(async (routineId: string, exerciseId: string, markerSeconds: number | null) => {
    await api(`/routines/${routineId}/exercises/${exerciseId}/marker`, { method: "PATCH", body: { markerSeconds } });
    setData(prev => ({ ...prev, routines: prev.routines.map(r => r.id === routineId ? { ...r, exercises: r.exercises.map(e => e.id === exerciseId ? { ...e, markerSeconds } : e) } : r) }));
  }, []);
  const startWorkout = useCallback(() => setData(prev => {
    if (!prev.activeRoutineId) return prev;
    if (prev.session?.routineId === prev.activeRoutineId) return prev;
    const now = Date.now();
    return { ...prev, session: { routineId: prev.activeRoutineId, startedAt: now, exerciseIndex: 0, completed: {}, restUntil: null, restTotal: prev.preferences.rest, note: "", setStartedAt: now, setElapsedMs: 0, pausedAt: null, totalPausedMs: 0, previewStartedAt: null } };
  }), []);
  const setElapsed = useCallback(() => { const s = data.session; return s ? Math.floor(((s.setElapsedMs ?? 0) + ((s.pausedAt ?? Date.now()) - (s.setStartedAt ?? Date.now()))) / 1000) : 0; }, [data.session]);
  const pauseWorkout = useCallback(() => setData(prev => prev.session && !prev.session.pausedAt ? { ...prev, session: { ...prev.session, pausedAt: Date.now() } } : prev), []);
  const resumeWorkout = useCallback(() => setData(prev => { const s = prev.session; if (!s?.pausedAt) return prev; const now = Date.now(); return { ...prev, session: { ...s, totalPausedMs: (s.totalPausedMs ?? 0) + now - s.pausedAt, setElapsedMs: (s.setElapsedMs ?? 0) + s.pausedAt - (s.setStartedAt ?? s.pausedAt), setStartedAt: now, pausedAt: null } }; }), []);
  const enterVideoPreview = useCallback(() => setData(prev => { if (!prev.session) return prev; const now = Date.now(); return { ...prev, session: { ...prev.session, previewStartedAt: now, pausedAt: prev.session.pausedAt ?? now } }; }), []);
  const leaveVideoPreview = useCallback(() => setData(prev => { const s = prev.session; if (!s?.previewStartedAt) return prev; const now = Date.now(), wasRunning = s.pausedAt === s.previewStartedAt; return { ...prev, session: { ...s, previewStartedAt: null, totalPausedMs: (s.totalPausedMs ?? 0) + (wasRunning ? now - s.previewStartedAt : 0), setElapsedMs: wasRunning ? (s.setElapsedMs ?? 0) + s.pausedAt! - (s.setStartedAt ?? s.pausedAt!) : s.setElapsedMs, setStartedAt: wasRunning ? now : s.setStartedAt, pausedAt: wasRunning ? null : s.pausedAt } }; }), []);
  const updateSetInput = useCallback((setInput: SetInput) => setData(prev => prev.session && !prev.session.restUntil && !prev.session.finishedAt ? { ...prev, session: { ...prev.session, setInput } } : prev), []);
  const completeSet = useCallback((expectedSet: string): string | null => {
    const session = data.session;
    if (!session) return "This set is no longer active.";
    if (completedSetKey.current === expectedSet) return "This set has already been completed.";
    const clock = Date.now();
    const result = completeSessionSet(session, data.routines.find(r => r.id === session.routineId), expectedSet, clock, data.preferences.units);
    if (result.error) return result.error;
    completedSetKey.current = activeSetKey(session);
    setData(prev => {
      if (!prev.session) return prev;
      const latest = completeSessionSet(prev.session, prev.routines.find(r => r.id === prev.session?.routineId), expectedSet, clock, prev.preferences.units);
      return latest.error ? prev : { ...prev, session: latest.session };
    });
    return null;
  }, [data.session, data.routines, data.preferences.units]);
  const skipExercise = useCallback((): "complete" | "session" => {
    if (!data.session || !activeRoutine) return "complete";
    const last = data.session.exerciseIndex >= activeRoutine.exercises.length - 1;
    if (!last) setData(prev => prev.session ? ({ ...prev, session: { ...prev.session, exerciseIndex: prev.session.exerciseIndex + 1, setInput: undefined, restUntil: null, setStartedAt: Date.now(), setElapsedMs: 0 } }) : prev);
    return last ? "complete" : "session";
  }, [activeRoutine, data.session]);
  const addRest = useCallback(() => setData(prev => prev.session ? { ...prev, session: { ...prev.session, restUntil: (prev.session.restUntil ?? Date.now()) + 15000, restTotal: prev.session.restTotal + 15 } } : prev), []);
  const nextExercise = useCallback((): "complete" | "session" => {
    if (!data.session || !activeRoutine) return "complete";
    const index = data.session.exerciseIndex;
    const nextIndex = (data.session.completed[index]?.length ?? 0) < activeRoutine.exercises[index].sets ? index : index + 1;
    if (nextIndex >= activeRoutine.exercises.length) return "complete";
    setData(prev => prev.session ? { ...prev, session: { ...prev.session, exerciseIndex: nextIndex, setInput: undefined, restUntil: null, setStartedAt: Date.now(), setElapsedMs: 0 } } : prev);
    return "session";
  }, [activeRoutine, data.session]);
  const setWorkoutNote = useCallback((note: string) => setData(prev => prev.session ? { ...prev, session: { ...prev.session, note } } : prev), []);
  const saveWorkout = useCallback(async () => {
    const s = data.session, r = activeRoutine;
    if (!s || !r || !Object.values(s.completed).some(sets => sets.length)) return false;
    if (completionInFlight.current) return false;
    completionInFlight.current = true;
    const exercises = r.exercises.map((e, index) => ({ name: e.name, sets: (s.completed[index] ?? []).map(set => ({ reps: set.reps, weightKg: set.weightKg, done: true as const })) })).filter(e => e.sets.length);
    const completedAt = s.completionTime ?? new Date(s.finishedAt ?? Date.now()).toISOString();
    const clientCompletionId = s.clientCompletionId ?? Crypto.randomUUID();
    if (!s.clientCompletionId || !s.completionTime) setData(prev => prev.session ? { ...prev, session: { ...prev.session, clientCompletionId, completionTime: completedAt } } : prev);
    const endTime = s.finishedAt ?? Date.now();
    const durationSeconds = Math.max(0, Math.floor((endTime - s.startedAt - (s.totalPausedMs ?? 0) - (s.pausedAt ? endTime - s.pausedAt : 0)) / 1000));
    try {
      await api("/workout-logs", { method: "POST", body: { clientCompletionId, routineId: r.id, completedAt, durationSeconds, completedData: { routineTitle: r.title, exercises } } });
      const completion: WorkoutCompletion = { ...s, id: uid(), completedAt: Date.now(), durationSeconds };
      setData(prev => ({ ...prev, completions: [completion, ...prev.completions], session: null, error: null }));
      return true;
    } catch (e) { setData(prev => ({ ...prev, error: message(e) })); return false; }
    finally { completionInFlight.current = false; }
  }, [data.session, activeRoutine]);
  const discardWorkout = useCallback(() => setData(prev => ({ ...prev, session: null })), []);
  const setPreferences = useCallback((preferences: Preferences) => setData(prev => ({ ...prev, preferences })), []);
  const value: AppContextValue = { data, hydrated, importSubmitting, activeRoutine, refreshRoutines, setSourceUrl, startImport, pollImport, selectRoutine, beginEditRoutine, updateDraftTitle, selectDraftExercise, addDraftExercise, updateDraftExercise, deleteDraftExercise, moveDraftExercise, saveDraft, deleteRoutine, deleteExercise, updateRoutineRest, retryVideo, updateMarker, startWorkout, completeSet, updateSetInput, setElapsed, pauseWorkout, resumeWorkout, enterVideoPreview, leaveVideoPreview, skipExercise, addRest, nextExercise, setWorkoutNote, saveWorkout, discardWorkout, setPreferences };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}
