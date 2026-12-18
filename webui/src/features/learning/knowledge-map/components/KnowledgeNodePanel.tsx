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
import type { NodeOps } from "@/features/learning/roadmap/lib/tree";
import type { KnowledgeNode } from "../types";

interface KnowledgeNodePanelProps {
  node: KnowledgeNode | null;
  path: string[];
  breadcrumb: string[];
  ops: NodeOps;
  isOrigin: boolean;
  generating: boolean;
  disabled: boolean;
  onGenerate: (path: string[], text: string) => Promise<boolean>;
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
  onGenerate,
  onClose,
}: KnowledgeNodePanelProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const canGenerate = text.trim().length > 0 && !generating && !disabled;

  async function submit() {
    if (!canGenerate) return;
    const ok = await onGenerate(path, text.trim());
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
                    disabled={disabled}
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
                  <p className="text-xs text-muted-foreground">
                    Write it in your own words, in any language. The model adds as many branches as your text supports.
                  </p>
                </div>
                <VoiceTextarea
                  id="knowledge-text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  rows={5}
                  maxLength={4000}
                  placeholder="For example: it is how a function gets its input and returns output…"
                  disabled={generating}
                />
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
                <h3 className="text-sm font-semibold">Your notes</h3>
                {node.notes ? (
                  <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">{node.notes}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing written yet.</p>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Add a branch by hand</h3>
                <AddPointForm
                  placeholder="Branch title…"
                  submitLabel="Add"
                  disabled={disabled || generating}
                  onSubmit={(title) => ops.add(path, title)}
                />
              </section>

              {!isOrigin && (
                <section>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full gap-2 text-destructive hover:text-destructive sm:h-9"
                    disabled={disabled || generating}
                    onClick={() => {
                      if (window.confirm(`Delete "${node.title}" and everything under it?`)) {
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
