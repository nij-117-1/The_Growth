// src/features/tools/habit-tracker/hooks/useToday.ts
"use client";

import { useEffect, useState } from "react";
import { dateKey } from "../lib/dates";

/**
 * Today's day key in the browser's time zone. It is null during server render and the first
 * client render, so the server and the browser never disagree about which day is "today".
 */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setToday(dateKey(new Date()));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, []);

  return today;
}
