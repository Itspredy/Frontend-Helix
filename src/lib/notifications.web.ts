export async function hasNotificationPermission() { return false; }
export async function requestNotificationOptIn() { return false; }
export async function cancelCompletionReminder() {}
export async function cancelAllRepCutReminders() {}
export async function scheduleCompletionReminder(): Promise<number> { throw new Error("Local notifications require the mobile app"); }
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
export async function reconcileVerifiedSubscriptionReminders(_state: VerifiedSubscriptionReminderState) {}
