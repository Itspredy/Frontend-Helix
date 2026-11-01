import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { PropsWithChildren } from "react";
import { AppState } from "react-native";
import { cancelAllRepCutReminders, cancelCompletionReminder, hasNotificationPermission, scheduleCompletionReminder } from "@/lib/notifications";

const STORAGE_KEY = "repcut.onboarding.v1";

export type Answers = {
  goals: string[];
  heard: string;
  days: string;
  sources: string[];
  age: string;
  organize: string;
  notifications: boolean;
  notificationChoiceMade: boolean;
  reminder: string;
  plan: string;
};

const emptyAnswers: Answers = {
  goals: [], heard: "", days: "", sources: [], age: "", organize: "",
  notifications: false, notificationChoiceMade: false, reminder: "7:00 PM", plan: "",
};

type SavedOnboarding = { step: number; completed: boolean; answers: Answers; completionReminderScheduledAt: number | null };
const initial: SavedOnboarding = { step: 1, completed: false, answers: emptyAnswers, completionReminderScheduledAt: null };

type OnboardingContextValue = SavedOnboarding & {
  loaded: boolean;
  goTo: (step: number) => void;
  choose: (key: keyof Pick<Answers, "goals" | "heard" | "days" | "sources" | "age" | "organize">, value: string) => void;
  setNotifications: (value: boolean) => void;
  cycleReminder: () => void;
  selectPlan: (plan: string) => void;
  finish: () => void;
  returnToPaywall: () => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function OnboardingProvider({ children }: PropsWithChildren) {
  const [saved, setSaved] = useState<SavedOnboarding>(initial);
  const [loaded, setLoaded] = useState(false);
  const notificationQueue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (!active || !raw) return;
      const value = JSON.parse(raw) as Partial<SavedOnboarding>;
      setSaved({
        step: Math.max(1, Math.min(15, Number(value.step) || 1)),
        completed: value.completed === true,
        completionReminderScheduledAt: typeof value.completionReminderScheduledAt === "number" ? value.completionReminderScheduledAt : null,
        answers: { ...emptyAnswers, ...value.answers,
          goals: Array.isArray(value.answers?.goals) ? value.answers.goals : [],
          sources: Array.isArray(value.answers?.sources) ? value.answers.sources : [],
        },
      });
    }).catch(() => { /* A fresh onboarding remains available. */ }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded) void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [loaded, saved]);

  useEffect(() => {
    if (!loaded) return;
    const sync = () => {
      notificationQueue.current = notificationQueue.current.then(async () => {
        if (!saved.answers.notifications) {
          await cancelAllRepCutReminders();
          return;
        }
        if (!(await hasNotificationPermission())) {
          await cancelAllRepCutReminders();
          setSaved(prev => ({ ...prev, answers: { ...prev.answers, notifications: false } }));
          return;
        }
        if (saved.completed) {
          await cancelCompletionReminder();
          return;
        }
        if (saved.completionReminderScheduledAt === null) {
          const dueAt = await scheduleCompletionReminder();
          setSaved(prev => prev.answers.notifications && !prev.completed && prev.completionReminderScheduledAt === null
            ? { ...prev, completionReminderScheduledAt: dueAt } : prev);
        }
      }).catch(() => { /* Retry when the app returns to the foreground. */ });
    };
    sync();
    const subscription = AppState.addEventListener("change", status => { if (status === "active") sync(); });
    return () => subscription.remove();
  }, [loaded, saved.answers.notifications, saved.completed, saved.completionReminderScheduledAt]);

  const goTo = (step: number) => setSaved(prev => ({ ...prev, step: Math.max(1, Math.min(15, step)) }));
  const choose: OnboardingContextValue["choose"] = (key, value) => setSaved(prev => {
    const current = prev.answers[key];
    const next = Array.isArray(current)
      ? current.includes(value) ? current.filter(item => item !== value) : [...current, value]
      : value;
    return { ...prev, answers: { ...prev.answers, [key]: next } };
  });
  const setNotifications = (value: boolean) => setSaved(prev => ({ ...prev, answers: { ...prev.answers, notifications: value, notificationChoiceMade: true } }));
  const cycleReminder = () => setSaved(prev => {
    const times = ["7:00 PM", "6:00 AM", "8:00 AM", "12:00 PM", "6:00 PM", "8:00 PM"];
    return { ...prev, answers: { ...prev.answers, reminder: times[(times.indexOf(prev.answers.reminder) + 1) % times.length] } };
  });
  const selectPlan = (plan: string) => setSaved(prev => ({ ...prev, answers: { ...prev.answers, plan } }));
  const finish = () => setSaved(prev => ({ ...prev, completed: true, step: 15 }));
  const returnToPaywall = () => setSaved(prev => ({ ...prev, completed: false, step: 13 }));

  return <OnboardingContext.Provider value={{ ...saved, loaded, goTo, choose, setNotifications, cycleReminder, selectPlan, finish, returnToPaywall }}>
    {children}
  </OnboardingContext.Provider>;
}

export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error("OnboardingProvider is missing");
  return value;
}
