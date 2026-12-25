"use client";

/** Pinned pages for this device, kept in localStorage and shared by every menu. */
import { useSyncExternalStore } from "react";
import { MAX_PINS, parsePins, togglePin, type Pin } from "../lib/pins";

const KEY = "nav.pins.v1";
const EVENT = "nav-pins-change";
const EMPTY: Pin[] = [];

let cachedRaw: string | null = null;
let cached: Pin[] = EMPTY;

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Same array until the stored text changes, as useSyncExternalStore requires. */
function snapshot(): Pin[] {
  const raw = read();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parsePins(raw);
  }
  return cached;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function toggle(pin: Pin) {
  try {
    localStorage.setItem(KEY, JSON.stringify(togglePin(snapshot(), pin)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Storage blocked or full: pinning is a convenience only.
  }
}

export function usePins() {
  const pins = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  return {
    pins,
    toggle,
    isPinned: (href: string) => pins.some((pin) => pin.href === href),
    isFull: pins.length >= MAX_PINS,
  };
}
