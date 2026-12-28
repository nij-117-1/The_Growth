/** Editor for one skill's subject.md. */
"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { SharedFileEditor } from "./shared-file-editor";
import type { Draft } from "./use-unsaved-warning";

export function SubjectEditor({ file, saved }: { file: string; saved: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);

  return (
    <Card className="max-w-3xl max-md:overflow-visible">
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Agents with &quot;profile&quot; on read this in this skill, can add to it, and it is sent to the AI model. Do not store secrets.
        </p>
        <SharedFileEditor
          file={file}
          saved={saved}
          draft={draft}
          onDraftChange={setDraft}
          example="Set my current focus to chord changes"
          placeholder={"## Current focus\n- \n\n## What is hard\n- \n\n## Next step\n- "}
        />
      </CardContent>
    </Card>
  );
}
