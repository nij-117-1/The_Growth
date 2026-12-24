// src/features/learning/memory/components/MemoryLayout.tsx
/** Shared layout for every Memory route: the tab bar above the page. */
import type { ReactNode } from "react";
import { MemoryTabs } from "./MemoryTabs";

export function MemoryLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MemoryTabs />
      {children}
    </>
  );
}
