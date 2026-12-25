/** Editor for the shared profile.md, with a starter template and recent changes. */
"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { loadProfile } from "../../actions/memory-actions";
import { MAX_PROFILE_LINES, PROFILE_FILE } from "../../lib/memory-text";
import { AiEdit } from "./ai-edit";
import { MemoryFileEditor } from "./memory-file-editor";
import { RecentChanges } from "./recent-changes";
import { isDirty, useUnsavedWarning, type Draft } from "./use-unsaved-warning";

const TEMPLATE = `## About me
- 

## Goals
- 

## Level
- 

## How I like answers
- 
`;

export function ProfileEditor({ initial }: { initial: string }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [version, setVersion] = useState(0);
  useUnsavedWarning(draft);
  const text = draft?.text ?? saved;
  const lines = text.trimEnd() ? text.trimEnd().split("\n").length : 0;

  async function reload() {
    try {
      setSaved(await loadProfile());
      setVersion((value) => value + 1);
    } catch {
      toast.error("Could not reload the profile.");
    }
  }

  return (
    <Card className="max-w-3xl max-md:overflow-visible">
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Every agent with &quot;profile&quot; on reads this file, and it is sent to the AI model. Do not store secrets.
        </p>
        <p className={lines > MAX_PROFILE_LINES ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>
          {lines} of {MAX_PROFILE_LINES} lines
        </p>
        <AiEdit file={PROFILE_FILE} example="Add that my goal is to pass a system design interview" blocked={isDirty(draft)} onApplied={reload} />
        <MemoryFileEditor
          agentId={null}
          path={PROFILE_FILE}
          saved={saved}
          draft={draft}
          onDraftChange={setDraft}
          onSaved={reload}
          onReload={reload}
          placeholder="Tell your agents about yourself."
          actions={
            !text.trim() && (
              <Button variant="outline" className="h-11 md:h-8" onClick={() => setDraft({ base: draft?.base ?? saved, text: TEMPLATE })}>
                Use a starting template
              </Button>
            )
          }
        />
        <RecentChanges scope={{ file: "profile.md" }} version={version} onUndone={reload} />
      </CardContent>
    </Card>
  );
}
