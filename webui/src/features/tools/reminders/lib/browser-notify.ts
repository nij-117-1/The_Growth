// src/features/tools/reminders/lib/browser-notify.ts
/**
 * Browser Notification API helpers, used in place of the RN app's device notifications.
 * Browsers only show these while the page is open. Every call is safe when unsupported.
 */

export type NotifyPermission = NotificationPermission | "unsupported";

export function getNotifyPermission(): NotifyPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/**
 * Asks for permission. Call it straight from a click handler (before any await) so browsers
 * accept it as a user gesture.
 */
export async function requestNotifyPermission(): Promise<boolean> {
  const current = getNotifyPermission();
  if (current === "unsupported") return false;
  if (current === "granted") return true;
  if (current === "denied") return false;
  try {
    return (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (getNotifyPermission() !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    // Some browsers refuse notifications outside a service worker. The in-app toast still shows.
  }
}
