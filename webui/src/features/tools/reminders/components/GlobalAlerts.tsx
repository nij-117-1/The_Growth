// src/features/tools/reminders/components/GlobalAlerts.tsx
"use client";

import { useAlerts } from "../hooks/useReminderScheduler";

/** Mounted once in the authenticated layout. Renders nothing. */
export function GlobalAlerts() {
  useAlerts();
  return null;
}
