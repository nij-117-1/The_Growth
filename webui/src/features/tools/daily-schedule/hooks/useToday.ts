// src/features/tools/daily-schedule/hooks/useToday.ts
"use client";

import { useEffect, useState } from "react";
import { dateKey } from "../lib/dates";

export interface Now {
  /** Day key, YYYY-MM-DD. */
  today: string;
  /** 24-hour HH:MM. */
  time: string;
}

/**
 * The browser's local day and time, refreshed so the list starts fresh at midnight. It is null
 * during server render and the first client render, so the server and the browser never disagree
 * about which day is "today".
 */
export function useNow(): Now | null {
  const [now, setNow] = useState<Now | null>(null);

  useEffect(() => {
    const update = () => {
      const date = new Date();
      const today = dateKey(date);
      const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
      setNow((current) => (current?.today === today && current.time === time ? current : { today, time }));
    };
    update();
    const id = setInterval(update, 15_000);
    // Timers are slowed or paused in hidden tabs and sleeping devices, so check again on return.
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return now;
}

export function useToday(): string | null {
  return useNow()?.today ?? null;
}
