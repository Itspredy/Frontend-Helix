import type { Exercise, Routine, SetLog, WorkoutSession } from "../types/model";

export const KG_TO_LB = 2.2046226218;
export function parseInteger(value: string, minimum: number): number | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) && number >= minimum ? number : null;
}

export function exerciseError(exercise: Pick<Exercise, "name" | "sets" | "restSeconds">): string | null {
  if (!exercise.name.trim()) return "Enter an exercise name.";
  if (!Number.isSafeInteger(exercise.sets) || exercise.sets < 1) return "Sets must be a whole number of 1 or more.";
  if (!Number.isSafeInteger(exercise.restSeconds) || exercise.restSeconds < 0) return "Rest seconds must be a whole number of 0 or more.";
  return null;
}

export type SetInput = { reps: string; weight: string; units: "kg" | "lb" };
export function parseSetInput(input: SetInput): { reps: string; weightKg: number | null; error: string | null } {
  const reps = input.reps.trim(), weight = input.weight.trim();
  if (reps && parseInteger(reps, 1) === null) return { reps, weightKg: null, error: "Reps must be a whole number of 1 or more, or left blank." };
  if (!weight) return { reps: reps ? String(Number(reps)) : "", weightKg: null, error: null };
  if (!/^\d+(?:\.\d+)?$/.test(weight)) return { reps, weightKg: null, error: "Enter a valid weight of 0 or more, or leave it blank." };
  const weightKg = Number(weight) / (input.units === "lb" ? KG_TO_LB : 1);
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 2000) return { reps, weightKg: null, error: "Weight must be between 0 and 2,000 kg (or its lb equivalent)." };
  return { reps: reps ? String(Number(reps)) : "", weightKg, error: null };
}

// A blank or range-based legacy rep entry must never count as recorded volume.
export function recordedVolumeKg(sets: Pick<SetLog, "reps" | "weightKg">[]): number | null {
  let recorded = false, total = 0;
  for (const set of sets) {
    const reps = parseInteger(set.reps, 1);
    if (reps === null || set.weightKg === null || !Number.isFinite(set.weightKg) || set.weightKg < 0) continue;
    recorded = true;
    total += reps * set.weightKg;
  }
  return recorded ? total : null;
}

export function activeSetKey(session: WorkoutSession): string {
  return `${session.routineId}:${session.startedAt}:${session.exerciseIndex}:${session.completed[session.exerciseIndex]?.length ?? 0}`;
}

export function completeSessionSet(session: WorkoutSession, routine: Routine | undefined, expectedSet: string, clock: number, units: "kg" | "lb"):
  { session: WorkoutSession; error: string | null } {
  const reject = (error: string) => ({ session, error });
  if (!routine || routine.id !== session.routineId || session.pausedAt || session.restUntil != null || session.finishedAt != null) return reject("This set is no longer active.");
  const index = session.exerciseIndex, exercise = routine.exercises[index], completed = session.completed[index] ?? [];
  if (!exercise || expectedSet !== activeSetKey(session) || completed.length >= exercise.sets) return reject("This set has already been completed.");
  const parsed = parseSetInput(session.setInput ?? { reps: "", weight: "", units });
  if (parsed.error) return reject(parsed.error);
  const set: SetLog = { reps: parsed.reps, weightKg: parsed.weightKg, doneAt: clock };
  const finished = completed.length + 1 >= exercise.sets && index === routine.exercises.length - 1;
  return { error: null, session: { ...session, completed: { ...session.completed, [index]: [...completed, set] }, setInput: undefined,
    restTotal: exercise.restSeconds, restUntil: finished ? null : clock + exercise.restSeconds * 1000,
    finishedAt: finished ? clock : session.finishedAt, setStartedAt: clock, setElapsedMs: 0 } };
}
