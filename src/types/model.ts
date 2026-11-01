export type Exercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  equipment: string[];
  muscleGroup: string;
  notes: string;
  markerSeconds?: number | null;
  slideIndex?: number | null;
  confidence?: number;
  sourceTimestamp?: string;
};

export type Routine = {
  id: string;
  title: string;
  estimatedDurationMinutes: number;
  sourceUrl?: string;
  sourcePlatform: string | null;
  thumbnailUrl?: string | null;
  videoDurationSeconds?: number | null;
  mediaKind?: "video" | "slideshow";
  slideCount?: number | null;
  exercises: Exercise[];
  createdAt: string;
  updatedAt: string;
};

export type SetLog = { reps: string; weightKg: number | null; doneAt: number };
export type WorkoutSession = {
  routineId: string;
  startedAt: number;
  exerciseIndex: number;
  completed: Record<number, SetLog[]>;
  restUntil: number | null;
  restTotal: number;
  note: string;
  setInput?: { reps: string; weight: string; units: "kg" | "lb" };
  setStartedAt?: number;
  setElapsedMs?: number;
  pausedAt?: number | null;
  totalPausedMs?: number;
  previewStartedAt?: number | null;
  clientCompletionId?: string;
  completionTime?: string;
  finishedAt?: number;
};
export type WorkoutCompletion = WorkoutSession & { id: string; completedAt: number; durationSeconds: number };
export type Preferences = { units: "kg" | "lb"; rest: number; sound: boolean };
export type Draft = { kind: "import" | "edit"; routine: Routine; editIndex: number; importId?: string };
export type DownloadStatus = { state: "downloading" | "available" | "failed"; progress: number | null; error?: string };
export type AppData = {
  routines: Routine[];
  activeRoutineId: string | null;
  sourceUrl: string;
  draft: Draft | null;
  session: WorkoutSession | null;
  completions: WorkoutCompletion[];
  importId: string | null;
  clientRequestId: string | null;
  importStage: string | null;
  downloads: Record<string, DownloadStatus>;
  loading: boolean;
  error: string | null;
  preferences: Preferences;
};
