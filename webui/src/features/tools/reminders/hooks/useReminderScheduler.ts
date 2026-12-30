// src/features/tools/reminders/hooks/useReminderScheduler.ts
"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { canBeep, playBeep } from "@/features/tools/counters/lib/beep";
import { answerReminderAction, getAlertSourcesAction, type AlertSources } from "../actions";
import { announceAlertsChanged, claimAlert, onAlertsChanged, readFired } from "../lib/alerts";
import { showBrowserNotification } from "../lib/browser-notify";
import type { ReminderAnswer } from "../lib/log";
import { formatClock, occurrencesBetween } from "../lib/schedule";

const TICK_MS = 1_000;
/** Reload after this long hidden, to pick up changes made on another device. */
const STALE_MS = 5 * 60_000;
/** Hidden tabs and tabs that cannot play sound wait, so a better tab can alert first. */
const HIDDEN_DELAY_MS = 4_000;
const MUTE_DELAY_MS = 2_000;
const MAX_LOOKBACK_MS = 24 * 60 * 60_000;
/** A countdown that ended longer ago than this is old news. */
const COUNTDOWN_LOOKBACK_MS = 12 * 60 * 60_000;

/** Logs "Done" or "Skipped" from a reminder's alert, then confirms it in a short toast. */
async function answerFromAlert(name: string, reminderId: string, dueAt: Date, answer: ReminderAnswer) {
  try {
    const result = await answerReminderAction({ reminderId, dueAt: dueAt.toISOString(), answer });
    if (!result.ok) {
      toast.error(`${name}: ${result.error}`);
      return;
    }
    announceAlertsChanged();
    toast.success(answer === "done" ? `${name}: marked done` : `${name}: skipped`, { duration: 4000 });
  } catch {
    toast.error(`${name}: your answer was not saved. Open Reminders to see what was recorded.`);
  }
}

/**
 * Fires reminders and finished countdowns while any tab of the app is open: a toast that stays,
 * plus a system notification when permitted. It only reads saved data, so it never overwrites
 * what a page saves. Each alert is claimed once across all tabs.
 */
export function useAlerts() {
  const [sources, setSources] = useState<AlertSources | null>(null);
  /** Per reminder: when this tab first saw this version of it. Nothing earlier fires. */
  const since = useRef(new Map<string, { version: string; at: number }>());

  useEffect(() => {
    let loadedAt = 0;
    let request = 0;
    const load = () => {
      const current = ++request;
      loadedAt = Date.now();
      getAlertSourcesAction()
        .then((result) => {
          if (result.ok && current === request) setSources(result.data);
        })
        .catch(() => {
          loadedAt = 0; // Offline: try again when the tab is next shown.
        });
    };
    // Deferred, so it never competes with the page the user opened.
    const first = setTimeout(load, 1_500);
    const shown = () => {
      if (!document.hidden && Date.now() - loadedAt > STALE_MS) load();
    };
    document.addEventListener("visibilitychange", shown);
    const unsubscribe = onAlertsChanged(load);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", shown);
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!sources) return;
    const now = Date.now();
    const reminders = sources.reminders.map((reminder) => {
      const version = JSON.stringify(reminder);
      let seen = since.current.get(reminder.id);
      if (seen?.version !== version) {
        seen = { version, at: now };
        since.current.set(reminder.id, seen);
      }
      return { reminder, from: seen.at };
    });
    if (reminders.length === 0 && sources.countdowns.length === 0) return;

    const tick = () => {
      const time = Date.now();
      const delay = document.hidden ? HIDDEN_DELAY_MS : 0;
      const fired = readFired();

      for (const { reminder, from } of reminders) {
        const key = `r:${reminder.id}`;
        const after = Math.max(from, time - MAX_LOOKBACK_MS, fired[key] ?? 0);
        // One alert per reminder, however many times were missed while the computer slept.
        const due = occurrencesBetween(reminder, new Date(after), new Date(time - delay));
        const last = due.at(-1);
        if (!last) continue;
        void claimAlert(key, last.getTime(), (previous) => {
          const missed = due.filter((at) => at.getTime() > previous).length - 1;
          const when = `Due at ${formatClock(last.getHours() * 60 + last.getMinutes())}`;
          const detail = missed > 0 ? `${when} · ${missed} earlier missed` : when;
          // Stays on screen until closed: a reminder that vanishes is easy to miss. Done and Skip log the answer.
          const answer = (choice: ReminderAnswer) => void answerFromAlert(reminder.name, reminder.id, last, choice);
          toast(reminder.name, {
            id: key,
            description: detail,
            duration: Infinity,
            closeButton: true,
            action: { label: "Done", onClick: () => answer("done") },
            cancel: { label: "Skip", onClick: () => answer("skipped") },
            // 44px touch targets on phones (sonner's own buttons are 24px). The ! overrides its built-in height.
            classNames: { actionButton: "h-11! px-4", cancelButton: "h-11! px-4" },
          });
          showBrowserNotification(reminder.name, detail, reminder.id);
        });
      }

      const wait = delay + (canBeep() ? 0 : MUTE_DELAY_MS);
      for (const countdown of sources.countdowns) {
        const key = `c:${countdown.id}`;
        const { endsAt } = countdown;
        if (endsAt > time - wait || endsAt < time - COUNTDOWN_LOOKBACK_MS || endsAt <= (fired[key] ?? 0)) continue;
        void claimAlert(key, endsAt, () => {
          toast.success(`Time is up: ${countdown.name}`, { id: key, duration: Infinity, closeButton: true });
          showBrowserNotification("Time is up", countdown.name, countdown.id);
          playBeep();
        });
      }
    };

    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [sources]);
}
