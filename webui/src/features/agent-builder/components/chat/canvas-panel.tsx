/**
 * The Markdown canvas of one conversation: preview, edit, versions, restore, copy
 * and download. Fills its parent, so the host decides the width (side panel or sheet).
 * Unsaved text is kept in sessionStorage and is never replaced by the agent's changes.
 */
"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Copy, Download, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { loadCanvas, loadCanvasVersion, restoreCanvasVersion, saveCanvas, type CanvasResult } from "../../actions/canvas-actions";
import { CANVAS_MAX_CHARS, type CanvasView } from "../../lib/canvas-text";
import { downloadText } from "../../lib/chat-export";
import { lineDiff, type DiffLine } from "../../lib/memory-text";
import { useUnsavedWarning } from "../memory/use-unsaved-warning";

interface CanvasPanelProps {
  agentId: string;
  threadId: string;
  /** Changes whenever the agent has changed the canvas. */
  refreshKey: number;
  /** The agent is replying. */
  busy: boolean;
  onClose: () => void;
  /** Inside the workspace, which has its own heading and close button. */
  embedded?: boolean;
}

/** An unsaved edit, and the saved version and text it started from. */
interface CanvasDraft {
  version: number;
  base: string;
  text: string;
}

const TOUCH = "min-h-11 sm:min-h-8";
const draftKey = (threadId: string) => `canvas-draft:${threadId}`;

function readDraft(threadId: string): CanvasDraft | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(draftKey(threadId)) ?? "null") as CanvasDraft | null;
    return value && typeof value.text === "string" && typeof value.base === "string" && Number.isInteger(value.version) ? value : null;
  } catch {
    return null;
  }
}

function storeDraft(threadId: string, draft: CanvasDraft | null) {
  try {
    if (draft) sessionStorage.setItem(draftKey(threadId), JSON.stringify(draft));
    else sessionStorage.removeItem(draftKey(threadId));
  } catch {
    // Storage can be full or blocked. The text stays on screen.
  }
}

export function CanvasPanel(props: CanvasPanelProps) {
  // Remounts for another conversation, so no state carries over.
  return <Canvas key={`${props.agentId}:${props.threadId}`} {...props} />;
}

function Canvas({ agentId, threadId, refreshKey, busy, onClose, embedded }: CanvasPanelProps) {
  const [view, setView] = useState<CanvasView | null>(null);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const [stored, setStored] = useState<CanvasDraft | null>(null);
  const [old, setOld] = useState<{ version: number; content: string | null } | null>(null);
  const [diff, setDiff] = useState<{ of: number; lines: DiffLine[] } | null>(null);
  const [actionError, setActionError] = useState("");
  const [saving, startSaving] = useTransition();
  const [comparing, startComparing] = useTransition();
  const restored = useRef(false);
  const wanted = useRef<number | null>(null);

  // A slow earlier load must not replace a newer version.
  const show = (next: CanvasView) => setView((current) => (current && next.version < current.version ? current : next));

  useEffect(() => {
    let current = true;
    void loadCanvas(agentId, threadId).then(
      (result) => {
        if (!current) return;
        if (!result.ok) {
          setLoadError(result.error);
          return;
        }
        setLoadError("");
        setView((previous) => (previous && result.canvas.version < previous.version ? previous : result.canvas));
        if (!restored.current) {
          restored.current = true;
          const kept = readDraft(threadId);
          if (kept) {
            setStored(kept);
            setMode("edit");
          }
        }
      },
      () => current && setLoadError("Could not load the canvas. Check your connection."),
    );
    return () => {
      current = false;
    };
  }, [agentId, threadId, refreshKey, attempt]);

  const draft = stored && stored.text !== view?.content ? stored : null;
  const conflict = draft !== null && view !== null && view.version !== draft.version;
  useUnsavedWarning(draft);

  function changeDraft(next: CanvasDraft | null) {
    setStored(next);
    storeDraft(threadId, next);
  }

  function type(text: string) {
    if (!view) return;
    const start = draft ?? { version: view.version, base: view.content, text: view.content };
    changeDraft(text === start.base && start.version === view.version ? null : { ...start, text });
  }

  function run(action: () => Promise<CanvasResult>, done: (canvas: CanvasView) => void) {
    setActionError("");
    startSaving(async () => {
      try {
        const result = await action();
        if (result.ok) {
          show(result.canvas);
          done(result.canvas);
          return;
        }
        setActionError(result.error);
        if (result.conflict) setAttempt((n) => n + 1);
      } catch {
        setActionError("Could not save. Your text is kept. Try again.");
      }
    });
  }

  function save(baseVersion: number) {
    if (!draft) return;
    const { text } = draft;
    run(
      () => saveCanvas(agentId, threadId, text, baseVersion),
      (canvas) => {
        changeDraft(null);
        toast.success(`Saved as version ${canvas.version}`);
      },
    );
  }

  function latest() {
    wanted.current = null;
    setOld(null);
    setActionError("");
  }

  async function pick(version: number) {
    if (version === view?.version) {
      latest();
      return;
    }
    wanted.current = version;
    setActionError("");
    setOld({ version, content: null });
    try {
      const result = await loadCanvasVersion(agentId, threadId, version);
      if (wanted.current !== version) return;
      if (result.ok) setOld({ version, content: result.content });
      else {
        setOld(null);
        setActionError(result.error);
      }
    } catch {
      if (wanted.current !== version) return;
      setOld(null);
      setActionError("Could not load that version. Try again.");
    }
  }

  function restore(version: number) {
    if (!view) return;
    run(
      () => restoreCanvasVersion(agentId, threadId, version, view.version),
      (canvas) => {
        latest();
        toast.success(`Restored as version ${canvas.version}`);
      },
    );
  }

  const shownVersion = old?.version ?? view?.version ?? 0;
  const shownContent = old ? (old.content ?? "") : (draft?.text ?? view?.content ?? "");
  const index = view?.versions.findIndex((item) => item.version === shownVersion) ?? -1;
  const previous = view && index >= 0 ? view.versions[index + 1] : undefined;
  const canCompare = index >= 0 && (previous !== undefined || shownVersion === 1) && (old !== null || !draft);
  const changes = canCompare && diff?.of === shownVersion ? diff.lines : null;

  function toggleChanges() {
    if (changes) {
      setDiff(null);
      return;
    }
    const of = shownVersion;
    const after = shownContent;
    setActionError("");
    startComparing(async () => {
      try {
        const result = previous ? await loadCanvasVersion(agentId, threadId, previous.version) : { ok: true as const, content: "" };
        if (result.ok) setDiff({ of, lines: lineDiff(result.content, after) });
        else setActionError(result.error);
      } catch {
        setActionError("Could not load the changes. Try again.");
      }
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(shownContent);
      toast.success("Copied");
    } catch {
      toast.error("Could not copy. Select the text and copy it yourself.");
    }
  }

  const tooLong = (draft?.text.length ?? 0) > CANVAS_MAX_CHARS;
  const locked = busy || saving;

  return (
    <section aria-label="Canvas" className="flex h-full min-h-0 min-w-0 flex-col bg-card text-card-foreground">
      {!embedded && (
      <header className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">Canvas</h2>
          <p className="text-xs text-muted-foreground">AI-generated content may be wrong. Check it before you use it.</p>
        </div>
        <Button variant="ghost" size="icon" className="size-11 sm:size-8" onClick={onClose} aria-label="Close canvas">
          <X aria-hidden />
        </Button>
      </header>
      )}

      {view && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          {!old && (
            <div role="group" aria-label="Canvas mode" className="flex gap-1">
              {(["preview", "edit"] as const).map((item) => (
                <Button key={item} variant={mode === item ? "secondary" : "ghost"} className={TOUCH} aria-pressed={mode === item} onClick={() => setMode(item)}>
                  {item === "preview" ? "Preview" : "Edit"}
                </Button>
              ))}
            </div>
          )}
          {view.versions.length > 0 && (
            <select
              aria-label="Canvas version"
              value={shownVersion}
              onChange={(event) => void pick(Number(event.target.value))}
              className="min-h-11 min-w-0 max-w-full flex-1 rounded-lg border border-border bg-background px-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8 sm:text-sm"
            >
              {view.versions.map((item) => (
                <option key={item.version} value={item.version}>
                  v{item.version} · {item.actor} · {new Date(item.at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </option>
              ))}
            </select>
          )}
          <div className="ml-auto flex gap-1">
            <Button variant="ghost" size="icon" className="size-11 sm:size-8" onClick={() => void copy()} disabled={!shownContent} aria-label="Copy canvas">
              <Copy aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-11 sm:size-8"
              onClick={() => downloadText(old ? `canvas-v${old.version}.md` : "canvas.md", shownContent)}
              disabled={!shownContent}
              aria-label="Download canvas as Markdown"
            >
              <Download aria-hidden />
            </Button>
          </div>
        </div>
      )}

      {busy && (
        <p role="status" className="shrink-0 bg-muted px-3 py-2 text-xs text-muted-foreground">
          The agent is replying. Saving and restoring are paused.
        </p>
      )}

      {loadError && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2 text-sm text-destructive">
          <span>{loadError}</span>
          <Button variant="outline" className={TOUCH} onClick={() => setAttempt((n) => n + 1)}>
            Retry
          </Button>
        </div>
      )}
      {actionError && (
        <p role="alert" className="shrink-0 px-3 py-2 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {conflict && !old && (
        <div role="alert" className="shrink-0 space-y-2 border-b border-border bg-muted px-3 py-2 text-sm">
          <p>The canvas changed while you were editing. Your text has not been replaced.</p>
          <details>
            <summary className="flex min-h-11 cursor-pointer items-center rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">
              Show the latest version
            </summary>
            <pre tabIndex={0} className="max-h-40 overflow-auto rounded-md border border-border bg-background p-2 font-mono text-xs whitespace-pre-wrap wrap-anywhere">
              {view.content || "(empty)"}
            </pre>
          </details>
          <div className="flex flex-wrap gap-2">
            <Button className={TOUCH} disabled={locked || tooLong} onClick={() => save(view.version)}>
              Keep mine (save as new version)
            </Button>
            <Button variant="outline" className={TOUCH} disabled={saving} onClick={() => changeDraft(null)}>
              Use latest
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
        {!view ? (
          !loadError && (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Loading the canvas…
            </p>
          )
        ) : changes ? (
          <DiffView lines={changes} />
        ) : old && old.content === null ? (
          <p role="status" className="text-sm text-muted-foreground">Loading version {old.version}…</p>
        ) : !old && mode === "edit" ? (
          <textarea
            aria-label="Canvas text (Markdown)"
            value={draft?.text ?? view.content}
            onChange={(event) => type(event.target.value)}
            readOnly={saving}
            placeholder={"# Study plan\n\n## Week 1\n- Read chapter 1"}
            className="min-h-48 w-full flex-1 resize-none rounded-lg border border-border bg-background p-3 font-mono text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          />
        ) : shownContent.trim() ? (
          <>
            {draft && !old && <p className="mb-2 text-xs text-muted-foreground">Preview of your unsaved edit.</p>}
            <MarkdownContent content={shownContent} layout="prose" className="[&_h1]:text-2xl [&_h2]:text-lg [&_h3]:text-base" />
          </>
        ) : (
          <div className="m-auto max-w-sm space-y-2 text-center text-sm text-muted-foreground">
            <p className="font-medium text-foreground">{old ? "This version is empty." : "The canvas is empty."}</p>
            {!old && (
              <>
                <p>Ask the agent to draft something, or write here yourself.</p>
                <p>For example: “Draft a one-week study plan for fractions in the canvas.”</p>
                <Button variant="outline" className={TOUCH} onClick={() => setMode("edit")}>
                  Write here
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {view && (old || draft || mode === "edit" || canCompare) && (
        <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-3 py-2">
          {canCompare && (
            <Button variant="ghost" className={TOUCH} aria-pressed={changes !== null} disabled={comparing || (old !== null && old.content === null)} onClick={toggleChanges}>
              {comparing ? "Loading changes…" : changes ? "Hide changes" : "Show changes"}
            </Button>
          )}
          {!old && (draft || mode === "edit") && (
            <span className={`text-xs ${tooLong ? "text-destructive" : "text-muted-foreground"}`} role={tooLong ? "alert" : undefined}>
              {(draft?.text ?? view.content).length.toLocaleString()} / {CANVAS_MAX_CHARS.toLocaleString()}
              {tooLong && " — too long to save"}
              {draft && " · Unsaved"}
            </span>
          )}
          <div className="ml-auto flex gap-2">
            {old ? (
              <>
                <Button variant="outline" className={TOUCH} onClick={latest}>
                  Back to latest
                </Button>
                <Button className={TOUCH} disabled={locked || old.content === null} onClick={() => restore(old.version)}>
                  {saving ? "Restoring…" : "Restore"}
                </Button>
              </>
            ) : (
              draft &&
              !conflict && (
                <>
                  <Button variant="outline" className={TOUCH} disabled={saving} onClick={() => changeDraft(null)}>
                    Discard
                  </Button>
                  <Button className={TOUCH} disabled={locked || tooLong} onClick={() => save(draft.version)}>
                    {saving ? "Saving…" : "Save"}
                  </Button>
                </>
              )
            )}
          </div>
        </footer>
      )}
    </section>
  );
}

function DiffView({ lines }: { lines: DiffLine[] }) {
  if (!lines.some((line) => line.type !== "same")) return <p className="text-sm text-muted-foreground">No line changes from the previous version.</p>;
  return (
    <div className="rounded-md border border-border font-mono text-xs whitespace-pre-wrap wrap-anywhere">
      {lines.map((line, i) => (
        <div key={i} className={line.type === "add" ? "bg-success/10 px-2 py-0.5 text-success" : line.type === "remove" ? "bg-destructive/10 px-2 py-0.5 text-destructive" : "px-2 py-0.5"}>
          {line.type !== "same" && <span className="sr-only">{line.type === "add" ? "Added: " : "Removed: "}</span>}
          {line.type === "add" ? "+ " : line.type === "remove" ? "- " : "  "}
          {line.text}
        </div>
      ))}
    </div>
  );
}
