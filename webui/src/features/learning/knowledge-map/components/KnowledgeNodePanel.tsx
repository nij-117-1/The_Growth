// src/features/learning/knowledge-map/components/KnowledgeNodePanel.tsx
/**
 * Side panel for one node. The learner writes what they know about it, and the model adds the
 * branches that text supports. The text stays on the node as its notes.
 */
"use client";

import { useState } from "react";
import { ChevronRight, Loader2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AddPointForm } from "@/features/learning/roadmap/components/AddPointForm";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { flattenNodes, type NodeOps } from "@/features/learning/roadmap/lib/tree";
import { NOTES_MAX, type KnowledgeNode } from "../types";

/** The outcome of the last branch request for a node. */
export interface NodeFeedback {
  tone: "info" | "error";
  message: string;
}

interface KnowledgeNodePanelProps {
  node: KnowledgeNode | null;
  path: string[];
  breadcrumb: string[];
  ops: NodeOps;
  isOrigin: boolean;
  generating: boolean;
  disabled: boolean;
  limitReached: boolean;
  onGenerate: (path: string[], text: string) => Promise<void>;
  /** What the learner has typed for this node but not sent. */
  text: string;
  onTextChange: (value: string) => void;
  /** Unsaved notes edit, or null when not editing. */
  notesDraft: string | null;
  onNotesDraftChange: (value: string | null) => void;
  feedback: NodeFeedback | null;
  onSelectPath: (path: string[]) => void;
  /** Replaces the learner's notes on the node at path. */
  onSaveNotes: (path: string[], notes: string) => void;
  onClose: () => void;
}

export function KnowledgeNodePanel({
  node,
  path,
  breadcrumb,
  ops,
  isOrigin,
  generating,
  disabled,
  limitReached,
  onGenerate,
  onSaveNotes,
  onClose,
  text,
  onTextChange,
  notesDraft,
  onNotesDraftChange,
  feedback,
  onSelectPath,
}: KnowledgeNodePanelProps) {
  const [editing, setEditing] = useState(false);
  const editingNotes = notesDraft !== null;

  const canGenerate = text.trim().length > 0 && !generating && !disabled && !limitReached;

  function submit() {
    if (canGenerate) void onGenerate(path, text.trim());
  }

  return (
    <Sheet open={node !== null} onOpenChange={(value) => !value && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {node && (
          <>
            <SheetHeader>
              <SheetTitle className="pr-8 text-left">{node.title}</SheetTitle>
              <SheetDescription className="text-left">
                {breadcrumb.length > 1 ? breadcrumb.join(" › ") : "Starting point"}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-6 px-4 pb-6">
              <section>
                {editing ? (
                  <InlineEditForm
                    initialValue={node.title}
                    disabled={disabled}
                    onSave={(title) => {
                      ops.rename(path, title);
                      setEditing(false);
                    }}
                    onCancel={() => setEditing(false)}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 w-full justify-start gap-2 sm:h-8"
                    disabled={disabled || generating}
                    onClick={() => setEditing(true)}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Rename
                  </Button>
                )}
              </section>

              <section className="space-y-3 rounded-lg border border-border p-3">
                <div>
                  <Label htmlFor="knowledge-text" className="text-sm font-semibold">
                    What do you already know about this?
                  </Label>
                  <p id="knowledge-text-hint" className="text-xs text-muted-foreground">
                    Write it in your own words, in any language. The model adds as many branches as your text supports.
                  </p>
                  <p id="knowledge-text-ai" className="text-xs text-muted-foreground">
                    Your text is sent to an AI model, which suggests branches. Suggested branches are AI-generated, so rename
                    or delete any you do not want.
                  </p>
                </div>
                <VoiceTextarea
                  id="knowledge-text"
                  value={text}
                  onChange={(event) => onTextChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                      event.preventDefault();
                      submit();
                    }
                  }}
                  rows={5}
                  maxLength={4000}
                  placeholder="For example: it is how a function gets its input and returns output…"
                  aria-describedby="knowledge-text-hint knowledge-text-ai"
                  disabled={generating}
                />
                {generating && (
                  <p role="status" className="text-xs text-muted-foreground">
                    Adding branches under &ldquo;{node.title}&rdquo;. Your text stays here until they are added.
                  </p>
                )}
                {feedback && !generating && (
                  <p
                    role={feedback.tone === "error" ? "alert" : "status"}
                    className={feedback.tone === "error" ? "text-sm text-destructive" : "text-sm text-foreground"}
                  >
                    {feedback.message}
                  </p>
                )}
                {limitReached && (
                  <p role="status" className="text-xs text-muted-foreground">
                    This map is full. Delete a branch to add more.
                  </p>
                )}
                <Button
                  type="button"
                  className="h-11 w-full gap-2 sm:h-9"
                  disabled={!canGenerate}
                  onClick={submit}
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Adding branches…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Add branches
                    </>
                  )}
                </Button>
              </section>

              {node.subtopics.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Branches ({node.subtopics.length})</h3>
                  <ul className="space-y-1">
                    {node.subtopics.map((child) => (
                      <li key={child.id}>
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-auto min-h-11 w-full justify-between gap-2 whitespace-normal text-left sm:min-h-9"
                          onClick={() => onSelectPath([...path, child.id])}
                        >
                          <span className="min-w-0 break-words">{child.title}</span>
                          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Your notes</h3>
                  {!editingNotes && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 gap-2 sm:h-8"
                      disabled={disabled || generating}
                      onClick={() => onNotesDraftChange(node.notes)}
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit notes
                    </Button>
                  )}
                </div>
                {editingNotes ? (
                  <div className="space-y-2">
                    <Label htmlFor="knowledge-notes" className="sr-only">
                      Notes for {node.title}
                    </Label>
                    <VoiceTextarea
                      id="knowledge-notes"
                      value={notesDraft ?? ""}
                      onChange={(event) => onNotesDraftChange(event.target.value)}
                      rows={6}
                      maxLength={NOTES_MAX}
                      disabled={disabled}
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        className="h-11 sm:h-8"
                        disabled={disabled}
                        onClick={() => {
                          onSaveNotes(path, (notesDraft ?? "").trim());
                          onNotesDraftChange(null);
                        }}
                      >
                        Save notes
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 sm:h-8"
                        onClick={() => onNotesDraftChange(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : node.notes ? (
                  <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">{node.notes}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing written yet.</p>
                )}
              </section>

              <details className="group rounded-lg border border-border p-3">
                <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0 [&::-webkit-details-marker]:hidden">
                  Add a branch by hand
                </summary>
                <div className="mt-2">
                  <AddPointForm
                    placeholder="Branch title…"
                    submitLabel="Add"
                    disabled={disabled || generating}
                    onSubmit={(title) => ops.add(path, title)}
                  />
                </div>
              </details>

              {!isOrigin && (
                <section>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full gap-2 text-destructive hover:text-destructive sm:h-9"
                    disabled={disabled || generating}
                    onClick={() => {
                      const below = flattenNodes(node.subtopics).length;
                      const message = `Delete "${node.title}" and its ${below} ${below === 1 ? "branch" : "branches"}?`;
                      // A single point has the undo toast; a whole subtree also asks first.
                      if (below === 0 || window.confirm(message)) {
                        ops.remove(path);
                        onClose();
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> Delete this branch
                  </Button>
                </section>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
