export type ExerciseDraft = {
  id?: string;
  name: string;
  sets?: number;
  reps?: string;
  restSeconds?: number;
  equipment: string[];
  muscleGroup?: string;
  notes?: string;
  sourceTimestamp?: string;
  confidence?: number;
  sortOrder?: number;
};
export type RoutineDraft = {
  title: string;
  estimatedDurationMinutes?: number;
  confidence?: number;
  sourceUrl?: string;
  exercises: ExerciseDraft[];
};
export type SourceMetadata = { platform: string | null; thumbnailUrl: string | null; author: string | null };
export type Routine = {
  id: string;
  importJobId?: string | null;
  sourceUrl?: string | null;
  source: SourceMetadata;
  title: string;
  estimatedDurationMinutes?: number | null;
  createdAt: string;
  updatedAt: string;
  exercises: (ExerciseDraft & { id: string; sortOrder: number })[];
};
export type ImportStatus = "QUEUED" | "PROCESSING" | "NEEDS_REVIEW" | "COMPLETED" | "FAILED" | "REJECTED";
export type ImportStage = "CREATED" | "DOWNLOADING" | "DOWNLOADED" | "CAPTION_CHECK" | "AUDIO_EXTRACT" |
  "TRANSCRIBING" | "TEXT_ANALYSIS" | "SCENE_DETECT" | "FRAME_ANALYSIS" | "DRAFT_READY" | "CLEANUP" | "DONE" | "ERROR";
export type ImportJob = {
  id: string; sourceUrl: string; sourcePlatform?: string | null; sourceTitle?: string | null;
  sourceThumbUrl?: string | null; sourceAuthor?: string | null; status: ImportStatus; stage: ImportStage;
  errorCode?: string | null; errorMessage?: string | null; confidence?: number | null;
  draft?: { routineJson: RoutineDraft } | null; routine?: Routine | null;
};
export type EditableImportDraft = {
  importId: string; sourceUrl: string; sourcePlatform?: string | null; sourceThumbUrl?: string | null;
  confidence?: number | null; draft: RoutineDraft;
};
export type CompletedSet = { reps: string; weightKg: number | null; done: true };
export type CompletedExercise = { name: string; sets: CompletedSet[] };
export type WorkoutCompletion = {
  clientCompletionId: string; routineId: string; completedAt: string; durationSeconds: number;
  completedData: { routineTitle: string; exercises: CompletedExercise[] };
};
export type WorkoutLog = WorkoutCompletion & { id: string; routineTitle: string | null; completedAt: string };
export type ProfileSummary = { routineCount: number; workoutCount: number; currentStreak: number; totalMinutes: number };
export type Preferences = { displayName: string; avatar: "athlete" | "initials"; units: "kg" | "lb"; timerSound: boolean; haptics: boolean; theme: "dark" | "system" };
export type WorkoutSession = {
  id: string; routine: Routine; startedAt: string; pausedAt: string | null; pausedMs: number;
  currentIndex: number; completed: Record<string, CompletedSet[]>; restUntil: string | null;
};
