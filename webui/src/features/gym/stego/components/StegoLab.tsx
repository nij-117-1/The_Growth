"use client";
/** Steganography Lab: find hidden messages, hide one in text, and hide one in a picture. */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: an inspector's bench with lens toggles
// over the message, an instant answer after each call, a saved record beside the bench, and results
// that update as you type instead of a button.
import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { DrillAnswer } from "../lib/drill";
import type { StegoSet } from "../lib/record";
import { FindDrill } from "./FindDrill";
import { HidePicture } from "./HidePicture";
import { HideText } from "./HideText";
import { linkButton } from "./shared";

const TABS = [
  { id: "find", label: "Find hidden" },
  { id: "text", label: "Hide in text" },
  { id: "picture", label: "Hide in picture" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function StegoLab({ initialDrill, initialSets }: { initialDrill: DrillAnswer[]; initialSets: StegoSet[] }) {
  const [tab, setTab] = useState<Tab>("find");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeys = (event: KeyboardEvent, index: number) => {
    const target =
      event.key === "ArrowRight" ? index + 1 : event.key === "ArrowLeft" ? index - 1 : event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : null;
    if (target === null) return;
    event.preventDefault();
    const next = (target + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <h1 className="text-2xl font-bold tracking-tight">Steganography Lab</h1>
          <Link href="/think/codes" className={linkButton}>Back to Codebreaker</Link>
        </div>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Encryption scrambles a message. Steganography hides that there is one, so the skill is spotting it.
        </p>
      </header>

      <div role="tablist" aria-label="Steganography modes" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 sm:inline-grid">
        {TABS.map((item, i) => (
          <Button
            key={item.id}
            ref={(node: HTMLButtonElement | null) => { tabRefs.current[i] = node; }}
            id={`stego-tab-${item.id}`}
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`stego-panel-${item.id}`}
            tabIndex={tab === item.id ? 0 : -1}
            variant={tab === item.id ? "default" : "ghost"}
            className="h-auto min-h-11 px-2 whitespace-normal sm:px-5"
            onClick={() => setTab(item.id)}
            onKeyDown={(event) => onKeys(event, i)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {/* All three stay mounted, so typed input and a half-done set survive a tab change. */}
      {TABS.map((item) => (
        <div key={item.id} role="tabpanel" id={`stego-panel-${item.id}`} aria-labelledby={`stego-tab-${item.id}`} hidden={tab !== item.id}>
          {item.id === "find" && <FindDrill initialDrill={initialDrill} initialSets={initialSets} onHide={() => setTab("text")} />}
          {item.id === "text" && <HideText />}
          {item.id === "picture" && <HidePicture />}
        </div>
      ))}
    </div>
  );
}
