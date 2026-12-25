/** The tutor guide written for this map: what the AI is told on every call. The learner can change it. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { GUIDE_MAX } from "../types";
import { Working } from "./node/Notice";

export interface GuideState {
  text: string;
  busy: boolean;
  error: string | null;
  load: () => void;
  rewrite: () => void;
  save: (text: string) => void;
}

export function MapGuide({ guide }: { guide: GuideState }) {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <details className="rounded-lg border border-border p-3" onToggle={(event) => event.currentTarget.open && guide.load()}>
      <summary className="min-h-6 max-md:min-h-11 max-md:content-center cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        How the AI tutors this map
      </summary>
      <div className="space-y-2 pt-2">
        {guide.busy && <Working>Writing a tutor guide for this map…</Working>}
        {guide.error && (
          <p role="alert" className="text-sm text-destructive">
            {guide.error}
          </p>
        )}
        {draft !== null ? (
          <Textarea aria-label="Tutor guide" rows={10} maxLength={GUIDE_MAX} value={draft} onChange={(event) => setDraft(event.target.value)} />
        ) : (
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {guide.text || "No guide yet. It is written from the map's subject and your master subject."}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {draft !== null ? (
            <>
              <Button
                type="button"
                size="sm"
                className="h-11 sm:h-11 md:h-8"
                disabled={guide.busy}
                onClick={() => {
                  guide.save(draft);
                  setDraft(null);
                }}
              >
                Save
              </Button>
              <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 md:h-8" onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" disabled={guide.busy} onClick={() => setDraft(guide.text)}>
                Edit
              </Button>
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" disabled={guide.busy} onClick={guide.rewrite}>
                {guide.text ? "Write again" : "Write guide"}
              </Button>
            </>
          )}
        </div>
      </div>
    </details>
  );
}
