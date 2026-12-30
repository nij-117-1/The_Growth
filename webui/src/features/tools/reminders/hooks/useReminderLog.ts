// src/features/tools/reminders/hooks/useReminderLog.ts
"use client";

import { useEffect, useState } from "react";
import { getReminderLogAction } from "../actions";
import { onAlertsChanged } from "../lib/alerts";
import type { ReminderLogEntry } from "../lib/log";

/**
 * The answer log for the Reminders page. It starts from the server's copy and reloads whenever any
 * tab answers an alert or changes a reminder. A failed reload keeps the last good copy.
 */
export function useReminderLog(initial: ReminderLogEntry[]): ReminderLogEntry[] {
  const [entries, setEntries] = useState(initial);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      getReminderLogAction()
        .then((result) => {
          if (active && result.ok) setEntries(result.data);
        })
        .catch(() => {
          // Offline: keep what is shown.
        });
    };
    const unsubscribe = onAlertsChanged(refresh);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return entries;
}
