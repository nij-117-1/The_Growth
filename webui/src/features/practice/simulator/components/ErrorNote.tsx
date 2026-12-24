"use client";

/** A readable failure message that scrolls itself into view, so it is not missed on a small screen. */
import { useEffect, useRef } from "react";

export function ErrorNote({ message }: { message: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest" });
  }, [message]);
  return (
    <p ref={ref} role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      {message}
    </p>
  );
}
