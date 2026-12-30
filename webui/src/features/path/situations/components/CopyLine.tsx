"use client";

/** Copies one line (usually a better line from feedback) so it can be used outside the app. */
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyLine({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return (
    <>
      <Button type="button" variant="outline" className="h-11" onClick={copy}>
        {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {state === "copied" ? "Copied" : label}
      </Button>
      <span role="status" className="sr-only">{state === "copied" ? "Copied to clipboard." : ""}</span>
      {state === "failed" && (
        <p role="alert" className="w-full text-xs text-destructive">
          Could not copy. Select the line and copy it yourself.
        </p>
      )}
    </>
  );
}
