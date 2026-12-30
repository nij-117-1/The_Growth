/** Cross-Examine: catch a liar, or be one. Both stay mounted so switching never drops a pending answer. */
"use client";

import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { BeLiar } from "./BeLiar";
import { FindLiar } from "./FindLiar";
import { Choice } from "./shared";

const MODES = ["Find the liar", "Be the liar"] as const;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the accusation is a sticky tray with three steps (lie, proof, how sure) above the evidence, so Accuse is always in view; empty states show a worked example and the next-case button sits in the result; setting and level have visible captions.
export function CrossExaminePage() {
  const { value: mode, setValue: setMode } = usePersistedState<(typeof MODES)[number]>({
    key: "practice.cross-examine.mode.v1",
    initialValue: "Find the liar",
  });
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Cross-Examine</h1>
      <Choice label="Mode" options={MODES} value={mode} onChange={setMode} />
      <div hidden={mode !== "Find the liar"}>
        <FindLiar />
      </div>
      <div hidden={mode !== "Be the liar"}>
        <BeLiar active={mode === "Be the liar"} />
      </div>
    </div>
  );
}
