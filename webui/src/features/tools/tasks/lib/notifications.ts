// src/features/tools/tasks/lib/notifications.ts
/**
 * Browser-side reminder helpers. Web has no scheduled device notifications, so
 * reminders fire while the Task Manager tab is open: an in-app toast, plus a
 * browser notification when the user has allowed them.
 */

export function reminderNotificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function hasReminderPermission(): boolean {
  return reminderNotificationsSupported() && Notification.permission === "granted";
}

/** Asks for browser notification permission. Call from a click handler so browsers accept it. */
export async function requestReminderPermission(): Promise<boolean> {
  if (!reminderNotificationsSupported()) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  return (await Notification.requestPermission()) === "granted";
}

export function showReminderNotification(title: string): void {
  if (!hasReminderPermission()) return;
  new Notification("Task reminder", { body: title });
}
