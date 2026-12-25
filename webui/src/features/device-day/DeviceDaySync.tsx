"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { localDayKey } from "@/features/tools/food-diary/lib/days";
import { DEVICE_DAY_COOKIE } from "./cookie";

/** Tells the server which day this device is on, and reloads the page data when it guessed another. */
export function DeviceDaySync({ day }: { day: string }) {
  const router = useRouter();
  useEffect(() => {
    const check = () => {
      const local = localDayKey(new Date());
      const stored = document.cookie.split("; ").find((part) => part.startsWith(`${DEVICE_DAY_COOKIE}=`))?.split("=")[1];
      document.cookie = `${DEVICE_DAY_COOKIE}=${local}; path=/; max-age=172800; samesite=lax`;
      // Refresh once per change, so a device clock far from the server's cannot loop.
      if (local !== day && stored !== local) router.refresh();
    };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [day, router]);
  return null;
}
