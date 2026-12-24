"use client";

// src/components/layout/sidebar-preference.tsx
/**
 * One open or collapsed choice for every sidebar in the app. The server reads the cookie that
 * <SidebarProvider> writes and passes it in, so a reload paints the right width at once.
 * With no choice yet, sidebars start open from 1280px and collapsed below that.
 */
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";

const WIDE_QUERY = "(min-width: 1280px)";

const Context = createContext<[boolean | null, (open: boolean) => void] | null>(null);

export function SidebarPreferenceProvider({ initial, children }: { initial: boolean | null; children: ReactNode }) {
  return <Context.Provider value={useState<boolean | null>(initial)}>{children}</Context.Provider>;
}

function subscribeWide(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Props for <SidebarProvider>. */
export function useSidebarPreference() {
  const context = useContext(Context);
  const local = useState<boolean | null>(null);
  const [choice, setChoice] = context ?? local;
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_QUERY).matches, () => true);
  return { open: choice ?? wide, onOpenChange: setChoice };
}
