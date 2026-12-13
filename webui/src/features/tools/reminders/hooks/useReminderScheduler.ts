// src/features/tools/reminders/hooks/useReminderScheduler.ts
"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { showBrowserNotification } from "../lib/browser-notify";
import { occurrencesBetween } from "../lib/schedule";
import type { Reminder } from "../types";

const CHECK_INTERVAL_MS = 15_000;
const MAX_ALERTS_PER_TICK = 5;

/**
 * Fires reminders while the page is open: an in-app toast, plus a browser notification when
 * permitted. Browsers cannot schedule notifications for a closed page, unlike the RN app.
 */
export function useReminderScheduler(reminders: Reminder[]) {
  const latest = useRef(reminders);

  useEffect(() => {
    latest.current = reminders;
  }, [reminders]);

  useEffect(() => {
    let lastCheck = Date.now();
    const tick = () => {
      const now = Date.now();
      const after = new Date(lastCheck);
      const upTo = new Date(now);
      lastCheck = now;

      let fired = 0;
      for (const reminder of latest.current) {
        for (const _at of occurrencesBetween(reminder, after, upTo)) {
          if (fired >= MAX_ALERTS_PER_TICK) return;
          fired += 1;
          toast(`Reminder: ${reminder.name}`);
          showBrowserNotification("Reminder", reminder.name);
        }
      }
    };

    const id = setInterval(tick, CHECK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);
}
