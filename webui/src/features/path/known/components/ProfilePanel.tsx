"use client";
/** "My one page": the live preview first, with copy and download. Name, About me, which work to include and the optional AI draft are folded under it. */
import { useState, useTransition } from "react";
import { Check, Copy, Download, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { draftAction, saveProfileAction } from "../actions";
import { formatDay, toProfileMarkdown } from "../lib/known";
import { KNOWN_LIMITS, type DraftKind, type Entry } from "../types";

interface Values {
  name: string;
  about: string;
}

interface Props {
  path: { id: string; field: string };
  /** Newest first. */
  entries: Entry[];
  values: Values;
  onValues: (values: Values) => void;
  excluded: ReadonlySet<string>;
  onExcluded: (ids: ReadonlySet<string>) => void;
  today: string;
  onAdd: () => void;
}

interface Note {
  message: string;
  problem: string;
}

const NO_NOTE: Note = { message: "", problem: "" };

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function ProfilePanel({ path, entries, values, onValues, excluded, onExcluded, today, onAdd }: Props) {
  // Two places can say something: the preview (copy, download) and the editor (save, AI draft).
  const [previewNote, setPreviewNote] = useState<Note>(NO_NOTE);
  const [editNote, setEditNote] = useState<Note>(NO_NOTE);
  const [ai, setAi] = useState<{ kind: DraftKind; text: string } | null>(null);
  const [aiError, setAiError] = useState("");
  const [previousAbout, setPreviousAbout] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [drafting, startDrafting] = useTransition();

  const chosen = entries.filter((entry) => !excluded.has(entry.id));
  const markdown = toProfileMarkdown({ ...values, field: path.field, entries: chosen });
  const tooMany = chosen.length > KNOWN_LIMITS.aiEntries;

  type Say = (message: string, problem?: string) => void;
  const sayPreview: Say = (message, problem = "") => setPreviewNote({ message, problem });
  const sayEdit: Say = (message, problem = "") => setEditNote({ message, problem });

  const copyText = async (text: string, what: string, say: Say) => {
    if (await copy(text)) say(`${what} copied.`);
    else say("", "Could not copy. Select the text and copy it yourself, or use Download.");
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `my-profile-${today}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    sayPreview("Profile downloaded.");
  };

  const save = () => {
    sayEdit("");
    startSaving(async () => {
      try {
        const result = await saveProfileAction({ pathId: path.id, ...values });
        if (!result.ok) return sayEdit("", result.error);
        sayEdit("Name and About me saved.");
      } catch {
        sayEdit("", "Could not save. Your text is still here, so try again.");
      }
    });
  };

  const makeDraft = (kind: DraftKind) => {
    setAiError("");
    startDrafting(async () => {
      try {
        const result = await draftAction({ pathId: path.id, kind, entryIds: chosen.map((entry) => entry.id) });
        if (!result.ok) return setAiError(result.error);
        setAi({ kind, text: result.data });
      } catch {
        setAiError("The AI could not be reached. Try again, or write it yourself.");
      }
    });
  };

  const toggle = (id: string) => {
    const next = new Set(excluded);
    if (!next.delete(id)) next.add(id);
    onExcluded(next);
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="known-preview" className="space-y-3 rounded-xl border bg-card p-4 lg:sticky lg:top-20">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="known-preview" className="font-semibold">Your one page</h2>
          <p className="text-sm text-muted-foreground">
            {chosen.length} of {entries.length} pieces of work included
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" onClick={() => copyText(markdown, "Profile", sayPreview)}>
            <Copy aria-hidden="true" />
            Copy profile
          </Button>
          <Button variant="outline" className="h-11" onClick={download}>
            <Download aria-hidden="true" />
            Download (.md)
          </Button>
        </div>
        <p role="status" className={previewNote.message ? "text-muted-foreground" : "sr-only"}>{previewNote.message}</p>
        {previewNote.problem && <p role="alert" className="text-destructive">{previewNote.problem}</p>}
        {entries.length === 0 && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-3">
            <p className="text-muted-foreground">Add at least one piece of work, then it appears here.</p>
            <Button variant="outline" className="h-11" onClick={onAdd}>Add your work</Button>
          </div>
        )}
        <p className="text-muted-foreground">Read it once before you send it. You decide where it goes.</p>
        <div className="max-h-[60dvh] overflow-y-auto rounded-lg border bg-background p-3" tabIndex={0} role="region" aria-label="Profile preview">
          <MarkdownContent content={markdown} layout="prose" size="compact" enableMath={false} listen={false} />
        </div>
      </section>

      <details className="rounded-xl border bg-card p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Edit my profile, choose work, or draft with AI</summary>
        <div className="space-y-4 pt-3">
          <p role="status" className={editNote.message ? "text-muted-foreground" : "sr-only"}>{editNote.message}</p>
          {editNote.problem && <p role="alert" className="text-destructive">{editNote.problem}</p>}

          <section aria-labelledby="known-about" className="space-y-3">
            <h3 id="known-about" className="font-semibold">About you</h3>
            <label className="block space-y-1 font-medium">
              Name to show <span className="font-normal text-muted-foreground">(optional, a first name is enough)</span>
              <Input
                value={values.name}
                onChange={(event) => onValues({ ...values, name: event.target.value })}
                maxLength={KNOWN_LIMITS.name}
                className="h-11"
              />
            </label>
            <label className="block space-y-1 font-medium">
              About me <span className="font-normal text-muted-foreground">(optional)</span>
              <Textarea
                value={values.about}
                onChange={(event) => onValues({ ...values, about: event.target.value })}
                maxLength={KNOWN_LIMITS.about}
                rows={4}
                placeholder="What you care about and what you are learning, in two or three sentences."
                className="font-normal"
              />
            </label>
            <Button variant="outline" className="h-11" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save for next time"}
            </Button>
          </section>

          <section aria-labelledby="known-choose" className="space-y-2">
            <h3 id="known-choose" className="font-semibold">Choose your work ({chosen.length} of {entries.length})</h3>
            {entries.length === 0 ? (
              <p className="text-muted-foreground">Add at least one piece of work, then you can choose what goes on the page.</p>
            ) : (
              <ul className="max-h-72 overflow-y-auto">
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
                      <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={!excluded.has(entry.id)} onChange={() => toggle(entry.id)} />
                      <span className="min-w-0 break-words">
                        {entry.title} <span className="text-muted-foreground">· {formatDay(entry.date)}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {entries.length > 0 && (
            <section aria-labelledby="known-ai" className="space-y-3">
              <h3 id="known-ai" className="flex items-center gap-2 font-semibold">
                <Sparkles aria-hidden="true" className="size-4" />
                Help me write it (optional AI)
              </h3>
              <p className="text-muted-foreground">
                Sends your field and the kind, date, title and “your part” text of the ticked work to the AI. Your name, links and goal are
                not added, so check those texts for private details first.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" className="h-11" disabled={drafting || !chosen.length || tooMany} onClick={() => makeDraft("bio")}>
                  Draft a short bio
                </Button>
                <Button variant="outline" className="h-11" disabled={drafting || !chosen.length || tooMany} onClick={() => makeDraft("post")}>
                  Draft a post
                </Button>
              </div>
              {!chosen.length && <p className="text-muted-foreground">Tick some work first.</p>}
              {tooMany && <p className="text-muted-foreground">Tick {KNOWN_LIMITS.aiEntries} or fewer to use the AI.</p>}
              <p role="status" className={drafting ? "text-muted-foreground" : "sr-only"}>
                {drafting ? "Writing a draft…" : ai ? "Draft ready." : ""}
              </p>
              {aiError && <p role="alert" className="text-destructive">{aiError}</p>}
              {ai && (
                <div className="space-y-2">
                  <label className="block space-y-1 font-medium">
                    AI-made {ai.kind === "bio" ? "bio" : "post"}. Check every fact and change anything that is wrong.
                    <Textarea value={ai.text} onChange={(event) => setAi({ ...ai, text: event.target.value })} rows={5} className="font-normal" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className="h-11" onClick={() => copyText(ai.text, "Draft", sayEdit)}>
                      <Copy aria-hidden="true" />
                      Copy draft
                    </Button>
                    {ai.kind === "bio" && (
                      <Button
                        variant="outline"
                        className="h-11"
                        disabled={values.about === ai.text}
                        onClick={() => {
                          setPreviousAbout(values.about);
                          onValues({ ...values, about: ai.text.slice(0, KNOWN_LIMITS.about) });
                          sayEdit("About me now has the draft.");
                        }}
                      >
                        <Check aria-hidden="true" />
                        Use as About me
                      </Button>
                    )}
                    {previousAbout !== null && (
                      <Button
                        variant="ghost"
                        className="h-11"
                        onClick={() => {
                          onValues({ ...values, about: previousAbout });
                          setPreviousAbout(null);
                          sayEdit("Your earlier About me is back.");
                        }}
                      >
                        Undo
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </details>
    </div>
  );
}
