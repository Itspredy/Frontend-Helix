import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "repcut-reminders";
const COMPLETION_KIND = "onboarding-completion";
const TRIAL_KIND = "verified-trial-ending";
const DAILY_KIND = "verified-daily-workout";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Workout and setup reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

export async function hasNotificationPermission() {
  const permission = await Notifications.getPermissionsAsync();
  return permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function requestNotificationOptIn() {
  await ensureChannel();
  if (await hasNotificationPermission()) return true;
  const permission = await Notifications.requestPermissionsAsync();
  return permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

async function cancelKind(kind: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(scheduled.filter(item => item.content.data?.repcutKind === kind)
    .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));
}

export async function cancelCompletionReminder() {
  await cancelKind(COMPLETION_KIND);
}

export async function cancelAllRepCutReminders() {
  await Promise.all([cancelKind(COMPLETION_KIND), cancelKind(TRIAL_KIND), cancelKind(DAILY_KIND)]);
}

export async function scheduleCompletionReminder(): Promise<number> {
  if (!(await hasNotificationPermission())) throw new Error("Notification permission is unavailable");
  await ensureChannel();
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existing = scheduled.find(item => item.content.data?.repcutKind === COMPLETION_KIND);
  if (existing) return Date.now();
  const dueAt = Date.now() + 24 * 60 * 60 * 1000;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Your workout setup is waiting",
      body: "Pick up where you left off in Helix.",
      data: { repcutKind: COMPLETION_KIND },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(dueAt), channelId: CHANNEL_ID },
  });
  return dueAt;
}

export type VerifiedSubscriptionReminderState = {
  source: "revenuecat";
  notificationsEnabled: boolean;
  entitlementActive: boolean;
  trialActive: boolean;
  trialEndAt: string | null;
  dailyReminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
};

// Only a future RevenueCat entitlement refresh should call this. The demo paywall has no verified dates.
export async function reconcileVerifiedSubscriptionReminders(state: VerifiedSubscriptionReminderState) {
  await cancelKind(TRIAL_KIND);
  await cancelKind(DAILY_KIND);
  if (!state.notificationsEnabled || !state.entitlementActive || !(await hasNotificationPermission())) return;
  await ensureChannel();
  const trialEnd = state.trialEndAt ? Date.parse(state.trialEndAt) : NaN;
  if (state.trialActive && Number.isFinite(trialEnd) && trialEnd - Date.now() > 24 * 60 * 60 * 1000) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Your trial ends tomorrow", body: "Review your subscription in the app.", data: { repcutKind: TRIAL_KIND } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(trialEnd - 24 * 60 * 60 * 1000), channelId: CHANNEL_ID },
    });
  }
  if (!state.trialActive && state.dailyReminderEnabled && Number.isInteger(state.reminderHour) && state.reminderHour >= 0 && state.reminderHour < 24 && Number.isInteger(state.reminderMinute) && state.reminderMinute >= 0 && state.reminderMinute < 60) {
    await Notifications.scheduleNotificationAsync({
      content: { title: "Time for your workout", body: "Your saved workouts are ready in Helix.", data: { repcutKind: DAILY_KIND } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: state.reminderHour, minute: state.reminderMinute, channelId: CHANNEL_ID },
    });
  }
}
