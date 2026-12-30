// src/features/admin-console/status.ts
/**
 * Pure helpers that turn saved admin settings into plain status lines for the
 * "Live now" summaries on System Settings and Billing. No server imports, so the
 * tests run in plain Node. Dates are printed in UTC so server and browser agree.
 */

export type StatusTone = "on" | "off" | "attention";

/** A next step the admin can take from this line. */
export interface StatusAction {
  label: string;
  href: string;
}

export interface StatusItem {
  label: string;
  value: string;
  detail?: string;
  tone: StatusTone;
  action?: StatusAction;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "12 Jan 2026" in UTC, or null when the stamp is missing or invalid. */
export function formatStamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

export function announcementStatus(saved: { updatedAt: string; updatedBy: string } | null): StatusItem {
  const label = "Dashboard announcement";
  if (!saved) {
    return { label, value: "Off", detail: "Nothing is shown at the top of dashboards.", tone: "off" };
  }
  const date = formatStamp(saved.updatedAt);
  const when = date ? `Published ${date} by ${saved.updatedBy}.` : `Published by ${saved.updatedBy}.`;
  return { label, value: "Showing to everyone", detail: when, tone: "on" };
}

export function sharedKeyStatus(view: { modelName: string; hasApiKey: boolean; updatedAt: string | null }): StatusItem {
  const label = "Shared AI model";
  if (!view.hasApiKey) {
    return {
      label,
      value: "Not set",
      detail: "Users need their own key to use AI.",
      tone: "attention",
    };
  }
  const date = formatStamp(view.updatedAt);
  return {
    label,
    value: view.modelName || "Key saved",
    detail: date ? `Key saved, updated ${date}. Users without their own key use it.` : "Key saved. Users without their own key use it.",
    tone: "on",
  };
}

/** Billing view of the shared key: who pays the provider, in plain words. */
export function modelUsageStatus(view: { modelName: string; hasApiKey: boolean }): StatusItem {
  const label = "Model usage";
  if (!view.hasApiKey) {
    return {
      label,
      value: "No shared key",
      detail: "Each user brings their own key. Add one to cover users without a key.",
      tone: "off",
    };
  }
  return {
    label,
    value: view.modelName || "Shared key",
    detail: "The provider behind this key bills the usage.",
    tone: "on",
  };
}

export interface AccountCounts {
  active: number;
  pending: number;
  inactive: number;
}

export function countAccounts(users: ReadonlyArray<{ status: string }>): AccountCounts {
  const counts: AccountCounts = { active: 0, pending: 0, inactive: 0 };
  for (const user of users) {
    if (user.status === "active") counts.active += 1;
    else if (user.status === "pending") counts.pending += 1;
    else if (user.status === "inactive") counts.inactive += 1;
  }
  return counts;
}

/**
 * Seats in use. When accounts wait for approval, the line links to that queue,
 * because approving them is the next step that changes the seat count.
 * `null` means the user list could not be loaded.
 */
export function seatsStatus(counts: AccountCounts | null): StatusItem {
  const label = "Seats in use";
  if (!counts) {
    return { label, value: "Could not load", detail: "Try again in a moment.", tone: "attention" };
  }
  const detail = `${counts.pending} waiting for approval, ${counts.inactive} inactive.`;
  if (counts.pending > 0) {
    const waiting = counts.pending === 1 ? "1 account" : `${counts.pending} accounts`;
    return {
      label,
      value: `${counts.active} active`,
      detail,
      tone: "on",
      action: { label: `Review ${waiting} waiting`, href: "/admin/users?status=pending" },
    };
  }
  return { label, value: `${counts.active} active`, detail, tone: "on" };
}
