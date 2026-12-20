// src/features/learning/knowledge-map/components/KnowledgeNodePanel.tsx
/**
 * Side panel for one node. The learner writes what they know about it, and the model adds the
 * branches that text supports. The text stays on the node as its notes.
 */
"use client";

import { useState } from "react";
import { Loader2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AddPointForm } from "@/features/learning/roadmap/components/AddPointForm";
import { InlineEditForm } from "@/features/learning/roadmap/components/InlineEditForm";
import { flattenNodes, type NodeOps } from "@/features/learning/roadmap/lib/tree";
import type { KnowledgeNode } from "../types";

/** Longest notes a node can hold. Matches the schema. */
const NOTES_MAX = 20000;

interface KnowledgeNodePanelProps {
  node: KnowledgeNode | null;
  path: string[];
  breadcrumb: string[];
  ops: NodeOps;
  isOrigin: boolean;
  generating: boolean;
  disabled: boolean;
  limitReached: boolean;
  onGenerate: (path: string[], text: string) => Promise<boolean>;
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
}: KnowledgeNodePanelProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [generateFailed, setGenerateFailed] = useState(false);

  const canGenerate = text.trim().length > 0 && !generating && !disabled && !limitReached;

  async function submit() {
    if (!canGenerate) return;
    setGenerateFailed(false);
    const ok = await onGenerate(path, text.trim());
    setGenerateFailed(!ok);
    if (ok) setText("");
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
                  onChange={(event) => setText(event.target.value)}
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
                {generateFailed && !generating && (
                  <p role="alert" className="text-xs text-destructive">
                    Branches were not added. Your text is still here, so you can try again.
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
                  onClick={() => void submit()}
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
                      onClick={() => {
                        setNotesDraft(node.notes);
                        setEditingNotes(true);
                      }}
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
                      value={notesDraft}
                      onChange={(event) => setNotesDraft(event.target.value)}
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
                          onSaveNotes(path, notesDraft.trim());
                          setEditingNotes(false);
                        }}
                      >
                        Save notes
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="h-11 sm:h-8"
                        onClick={() => setEditingNotes(false)}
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
                      const message =
                        below > 0
                          ? `Delete "${node.title}" and its ${below} ${below === 1 ? "branch" : "branches"}?`
                          : `Delete "${node.title}"?`;
                      if (window.confirm(message)) {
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
