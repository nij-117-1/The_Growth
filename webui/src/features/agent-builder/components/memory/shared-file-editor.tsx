// src/features/agent-builder/components/memory/shared-file-editor.tsx
/** A shared file as Markdown: edit with AI or by hand, with recent changes. */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SharedFile } from "../../lib/memory-text";
import { AiEdit } from "./ai-edit";
import { MemoryFileEditor } from "./memory-file-editor";
import { RecentChanges } from "./recent-changes";
import { isDirty, useUnsavedWarning, type Draft } from "./use-unsaved-warning";

interface SharedFileEditorProps {
  file: SharedFile;
  /** The saved text, from the server page. */
  saved: string;
  draft: Draft | null;
  onDraftChange: (draft: Draft | null) => void;
  example: string;
  placeholder: string;
}

export function SharedFileEditor({ file, saved, draft, onDraftChange, example, placeholder }: SharedFileEditorProps) {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  useUnsavedWarning(draft);

  function refresh() {
    setVersion((value) => value + 1);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <AiEdit file={file} example={example} blocked={isDirty(draft)} onApplied={refresh} />
      <MemoryFileEditor agentId={null} path={file} saved={saved} draft={draft} onDraftChange={onDraftChange} onSaved={refresh} onReload={refresh} placeholder={placeholder} />
      <RecentChanges scope={{ file }} version={version} onUndone={refresh} />
    </div>
  );
}
