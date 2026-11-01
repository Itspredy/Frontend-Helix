import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import * as Crypto from "expo-crypto";
import { acceptImport, ApiError, createImport, createWorkoutLog, deleteRoutine, getImport, getRoutines, setApiDeviceId, updateRoutine } from "@/services/api";
import { defaultPreferences, getOrCreateDeviceId, readDraft, readImport, readPendingCompletion, readPendingRequest, readPreferences, readSession, saveDraftLocal, saveImport, savePendingCompletion, savePendingRequest, savePreferences, saveSession } from "@/services/storage";
import type { EditableImportDraft, ImportJob, Preferences, Routine, RoutineDraft, WorkoutCompletion, WorkoutSession } from "@/types/workout";

type State = {
  hydrated: boolean; routines: Routine[]; libraryLoading: boolean; libraryError: string | null;
  activeImport: { id: string; sourceUrl: string; clientRequestId: string } | null;
  pendingRequest: { sourceUrl: string; clientRequestId: string } | null;
  importJob: ImportJob | null; importError: string | null; activeDraft: EditableImportDraft | null;
  preferences: Preferences; session: WorkoutSession | null; pendingCompletion: WorkoutCompletion | null; completionError: string | null;
  refreshLibrary: () => Promise<void>; startImport: (sourceUrl: string) => Promise<boolean>; refreshImport: () => Promise<void>;
  updateDraft: (draft: RoutineDraft) => void; saveDraft: (draft?: RoutineDraft) => Promise<boolean>; saveRoutineEdits: (id: string, draft: RoutineDraft) => Promise<boolean>;
  removeRoutine: (id: string) => Promise<boolean>; clearImport: () => Promise<void>; setPreferences: (value: Preferences) => void;
  startWorkout: (routine: Routine) => void; setCurrentExercise: (index: number) => void;
  toggleSet: (exerciseId: string, setIndex: number, reps: string, weightKg: number | null) => void;
  pauseWorkout: () => void; resumeWorkout: () => void; abandonWorkout: () => void;
  finishWorkout: () => Promise<boolean>; retryCompletion: () => Promise<boolean>;
};
const Context = createContext<State | null>(null);
export function useWorkoutApp() { const state = useContext(Context); if (!state) throw new Error("WorkoutAppProvider missing"); return state; }
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : "Something went wrong. Please try again."; }
export function validateDraft(draft: RoutineDraft): string | null {
  if (!draft.title.trim()) return "Add a routine title.";
  if (!draft.exercises.length) return "Add at least one exercise.";
  for (const exercise of draft.exercises) {
    if (!exercise.name.trim()) return "Each exercise needs a name.";
    if (exercise.sets !== undefined && (!Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 100)) return "Sets must be between 1 and 100.";
    if (exercise.restSeconds !== undefined && (!Number.isInteger(exercise.restSeconds) || exercise.restSeconds < 0 || exercise.restSeconds > 3600)) return "Rest must be between 0 and 3600 seconds.";
  }
  return null;
}
export function WorkoutAppProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const [activeImport, setActiveImport] = useState<State["activeImport"]>(null);
  const [pendingRequest, setPendingRequest] = useState<State["pendingRequest"]>(null);
  const [importJob, setImportJob] = useState<ImportJob | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [activeDraft, setActiveDraft] = useState<EditableImportDraft | null>(null);
  const [preferences, setPreferencesState] = useState<Preferences>(defaultPreferences);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [pendingCompletion, setPendingCompletion] = useState<WorkoutCompletion | null>(null);
  const [completionError, setCompletionError] = useState<string | null>(null);

  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true); setLibraryError(null);
    try { setRoutines(await getRoutines()); } catch (error) { setLibraryError(errorMessage(error)); }
    finally { setLibraryLoading(false); }
  }, []);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const deviceId = await getOrCreateDeviceId();
        if (!live) return;
        setApiDeviceId(deviceId);
        const [prefs, importState, requestState, draft, workout, completion] = await Promise.all([
          readPreferences(), readImport(), readPendingRequest(), readDraft(), readSession(), readPendingCompletion()
        ]);
        if (!live) return;
        setPreferencesState(prefs); setActiveImport(importState); setPendingRequest(requestState);
        setActiveDraft(draft); setSession(workout); setPendingCompletion(completion);
        await refreshLibrary();
      } finally { if (live) setHydrated(true); }
    })().catch(error => { if (live) { setLibraryError(errorMessage(error)); setHydrated(true); setLibraryLoading(false); } });
    return () => { live = false; };
  }, [refreshLibrary]);
  useEffect(() => { if (hydrated) void saveSession(session); }, [session, hydrated]);
  const startImport = useCallback(async (sourceUrl: string) => {
    setImportError(null);
    const remembered = pendingRequest?.sourceUrl === sourceUrl ? pendingRequest : { sourceUrl, clientRequestId: Crypto.randomUUID() };
    setPendingRequest(remembered); await savePendingRequest(remembered);
    try {
      const created = await createImport(sourceUrl, remembered.clientRequestId);
      const next = { id: created.importId, ...remembered };
      setActiveImport(next); await saveImport(next);
      setPendingRequest(null); await savePendingRequest(null);
      setImportJob(null); return true;
    } catch (error) { setImportError(errorMessage(error)); return false; }
  }, [pendingRequest]);
  const refreshImport = useCallback(async () => {
    if (!activeImport) return;
    try {
      const job = await getImport(activeImport.id);
      setImportJob(job); setImportError(job.errorMessage ?? null);
      if (job.status === "NEEDS_REVIEW" && job.draft) {
        const existing = activeDraft?.importId === job.id ? activeDraft : {
          importId: job.id, sourceUrl: job.sourceUrl, sourcePlatform: job.sourcePlatform,
          sourceThumbUrl: job.sourceThumbUrl, confidence: job.confidence,
          draft: { ...job.draft.routineJson, sourceUrl: job.sourceUrl }
        };
        setActiveDraft(existing); await saveDraftLocal(existing);
      }
      if (job.status === "COMPLETED" && job.routine) await refreshLibrary();
    } catch (error) { setImportError(errorMessage(error)); }
  }, [activeImport, activeDraft, refreshLibrary]);
  const updateDraft = useCallback((draft: RoutineDraft) => {
    setActiveDraft(current => {
      const next = current ? { ...current, draft } : null;
      void saveDraftLocal(next); return next;
    });
  }, []);
  const clearImport = useCallback(async () => {
    setActiveImport(null); setImportJob(null); setActiveDraft(null); setImportError(null);
    await Promise.all([saveImport(null), saveDraftLocal(null)]);
  }, []);
  const saveDraft = useCallback(async (latestDraft?: RoutineDraft) => {
    if (!activeDraft) return false;
    const finalDraft = latestDraft ?? activeDraft.draft;
    const validation = validateDraft(finalDraft);
    if (validation) { setImportError(validation); return false; }
    try {
      await acceptImport(activeDraft.importId, finalDraft);
      await clearImport(); await refreshLibrary(); return true;
    } catch (error) { setImportError(errorMessage(error)); return false; }
  }, [activeDraft, clearImport, refreshLibrary]);
  const saveRoutineEdits = useCallback(async (id: string, draft: RoutineDraft) => {
    const validation = validateDraft(draft);
    if (validation) { setLibraryError(validation); return false; }
    try { await updateRoutine(id, draft); await refreshLibrary(); return true; }
    catch (error) { setLibraryError(errorMessage(error)); return false; }
  }, [refreshLibrary]);
  const removeRoutine = useCallback(async (id: string) => {
    try { await deleteRoutine(id); await refreshLibrary(); return true; }
    catch (error) { setLibraryError(errorMessage(error)); return false; }
  }, [refreshLibrary]);
  const setPreferences = useCallback((value: Preferences) => { setPreferencesState(value); void savePreferences(value); }, []);
  const startWorkout = useCallback((routine: Routine) => {
    const next: WorkoutSession = { id: Crypto.randomUUID(), routine, startedAt: new Date().toISOString(), pausedAt: null,
      pausedMs: 0, currentIndex: 0, completed: {}, restUntil: null };
    setSession(next); void saveSession(next);
  }, []);
  const setCurrentExercise = useCallback((index: number) => {
    setSession(current => current ? { ...current, currentIndex: Math.max(0, Math.min(index, current.routine.exercises.length - 1)), restUntil: null } : null);
  }, []);
  const toggleSet = useCallback((exerciseId: string, setIndex: number, reps: string, weightKg: number | null) => {
    setSession(current => {
      if (!current || current.pausedAt) return current;
      const exercise = current.routine.exercises.find(x => x.id === exerciseId);
      if (!exercise) return current;
      const sets = [...(current.completed[exerciseId] ?? [])];
      // A completed set is stored at its displayed index. Removing it does not shift later sets.
      if (sets[setIndex]) delete sets[setIndex]; else sets[setIndex] = { reps, weightKg, done: true };
      return { ...current, completed: { ...current.completed, [exerciseId]: sets },
        restUntil: sets[setIndex] && exercise.restSeconds ? new Date(Date.now() + exercise.restSeconds * 1000).toISOString() : null };
    });
  }, []);
  const pauseWorkout = useCallback(() => setSession(current => current && !current.pausedAt ? { ...current, pausedAt: new Date().toISOString() } : current), []);
  const resumeWorkout = useCallback(() => setSession(current => {
    if (!current?.pausedAt) return current;
    const elapsed = Date.now() - new Date(current.pausedAt).getTime();
    return { ...current, pausedAt: null, pausedMs: current.pausedMs + elapsed,
      restUntil: current.restUntil ? new Date(new Date(current.restUntil).getTime() + elapsed).toISOString() : null };
  }), []);
  const abandonWorkout = useCallback(() => { setSession(null); void saveSession(null); }, []);
  const retryCompletion = useCallback(async () => {
    const completion = pendingCompletion ?? await readPendingCompletion();
    if (!completion) return false;
    setCompletionError(null);
    try {
      await createWorkoutLog(completion);
      setPendingCompletion(null); await savePendingCompletion(null);
      setSession(null); await saveSession(null);
      return true;
    } catch (error) { setCompletionError(errorMessage(error)); return false; }
  }, [pendingCompletion]);
  const finishWorkout = useCallback(async () => {
    if (!session) return false;
    const exercises = session.routine.exercises.map(exercise => ({
      name: exercise.name, sets: (session.completed[exercise.id] ?? []).filter(Boolean)
    })).filter(exercise => exercise.sets.length);
    if (!exercises.length) { setCompletionError("Complete at least one set before finishing."); return false; }
    const durationSeconds = Math.max(0, Math.floor((Date.now() - new Date(session.startedAt).getTime() - session.pausedMs -
      (session.pausedAt ? Date.now() - new Date(session.pausedAt).getTime() : 0)) / 1000));
    const next: WorkoutCompletion = {
      clientCompletionId: session.id, routineId: session.routine.id, completedAt: new Date().toISOString(),
      durationSeconds: Math.min(durationSeconds, 86400),
      completedData: { routineTitle: session.routine.title, exercises }
    };
    setPendingCompletion(next); await savePendingCompletion(next);
    setCompletionError(null);
    try { await createWorkoutLog(next); setPendingCompletion(null); await savePendingCompletion(null); setSession(null); await saveSession(null); return true; }
    catch (error) { setCompletionError(errorMessage(error)); return false; }
  }, [session]);
  return <Context.Provider value={{ hydrated, routines, libraryLoading, libraryError, activeImport, pendingRequest,
    importJob, importError, activeDraft, preferences, session, pendingCompletion, completionError,
    refreshLibrary, startImport, refreshImport, updateDraft, saveDraft, saveRoutineEdits, removeRoutine, clearImport,
    setPreferences, startWorkout, setCurrentExercise, toggleSet, pauseWorkout, resumeWorkout, abandonWorkout,
    finishWorkout, retryCompletion }}>{children}</Context.Provider>;
}
