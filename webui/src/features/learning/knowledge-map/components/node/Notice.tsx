"use client";

import { Loader2 } from "lucide-react";
import type { Notice as NoticeValue } from "./controller";

export function Notice({ value }: { value?: NoticeValue }) {
  if (!value) return null;
  return (
    <p role={value.tone === "error" ? "alert" : "status"} className={value.tone === "error" ? "text-sm text-destructive" : "text-sm"}>
      {value.message}
    </p>
  );
}

export function Working({ children }: { children: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
      {children}
    </p>
  );
}
