// src/features/tools/markdown-viewer/components/pages/MarkdownViewerPage.tsx
/**
 * Markdown Viewer: edit Markdown and preview the rendered output. Side by
 * side from `lg`; on phones the editor and preview are tabs so each gets the
 * full width. Clear, Sample and Open file ask for confirmation because they
 * replace the document.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, Copy, Download, FileText, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { toast } from "sonner";

const STORAGE_KEY = "tools.markdown-viewer.content.v1";

const SAMPLE = `# Markdown Viewer

Type or paste **Markdown** in the editor and see the rendered result in the preview.

## Features

- Live preview as you type
- GitHub-flavored Markdown (tables, task lists, strikethrough)
- Math support with \`$inline$\` and \`$$block$$\`
- Code blocks with syntax highlighting

| Column A | Column B |
|----------|----------|
| Row 1    | Value 1  |
| Row 2    | Value 2  |

- [x] Done
- [ ] Todo

\`\`\`ts
const greeting = "Hello, Markdown!";
console.log(greeting);
\`\`\`
`;

/**
 * The page owns the only <h1>. For the preview only, a level-1 heading in the
 * user's text is rendered one level lower (outside code fences); the source
 * text and downloads are untouched.
 */
function demoteTopHeading(markdown: string): string {
  let fenced = false;
  return markdown
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      return !fenced && /^#\s/.test(line) ? `#${line}` : line;
    })
    .join("\n");
}

function countWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function MarkdownViewerPage() {
  const [content, setContent] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [confirm, setConfirm] = useState<"clear" | "sample" | "open" | null>(null);
  const [pendingFile, setPendingFile] = useState<{ text: string; name: string } | null>(null);
  const [fileName, setFileName] = useState("document.md");
  const saveFailed = useRef(false);

  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      setContent(saved !== null ? saved : SAMPLE);
    } catch {
      setContent(SAMPLE);
    }
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, content);
      saveFailed.current = false;
    } catch {
      // The header says the document is saved in this browser, so say when it is not. Once per failure.
      if (!saveFailed.current) {
        toast.error("Could not save in this browser. Copy or download your text to keep it.");
      }
      saveFailed.current = true;
    }
  }, [content, hydrated]);

  const handleCopy = async () => {
    if (!content.trim()) {
      toast("Nothing to copy yet. Write something first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Markdown copied to clipboard");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleDownload = () => {
    if (!content.trim()) {
      toast("Nothing to download yet. Write something first.");
      return;
    }
    try {
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${fileName}`);
    } catch {
      toast.error("Could not download file");
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  // Replacing the document also sets the download name (default unless a file was opened).
  const replaceDocument = (text: string, name = "document.md") => {
    setContent(text);
    setFileName(name);
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const base = file.name.replace(/\.(md|markdown|txt)$/i, "") || "document";
      const name = `${base}.md`;
      // Opening a file replaces the text, so ask first when there is something to lose.
      if (content.trim() && content !== SAMPLE) {
        setPendingFile({ text, name });
        setConfirm("open");
      } else {
        replaceDocument(text, name);
        toast.success(`Loaded ${file.name}`);
      }
    } catch {
      toast.error("Could not read file");
    } finally {
      event.target.value = "";
    }
  };

  const handleConfirmed = () => {
    if (confirm === "open" && pendingFile) {
      replaceDocument(pendingFile.text, pendingFile.name);
      toast.success(`Loaded ${pendingFile.name}`);
    } else if (confirm === "sample") {
      replaceDocument(SAMPLE);
      toast.success("Replaced with the sample document");
    } else if (confirm === "clear") {
      replaceDocument("");
    }
    setPendingFile(null);
    setConfirm(null);
  };

  // Only ask when there is something to lose.
  const askBeforeReplacing = (kind: "clear" | "sample") => {
    if (content.trim() && content !== SAMPLE) setConfirm(kind);
    else if (kind === "sample") replaceDocument(SAMPLE);
    else replaceDocument("");
  };

  const toolbarButton = "h-11 sm:h-8";
  const stats = `${countWords(content)} words · ${content.length} chars`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Markdown Viewer</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Write Markdown and see it rendered. Your document is saved in this browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Document actions">
          <Button variant="outline" className={toolbarButton} onClick={handleUploadClick}>
            <Upload className="size-4" />
            Open file
          </Button>
          <Button variant="outline" className={toolbarButton} onClick={handleDownload}>
            <Download className="size-4" />
            Download
          </Button>
          <Button variant="outline" className={toolbarButton} onClick={handleCopy}>
            <Copy className="size-4" />
            Copy
          </Button>
          <Button variant="ghost" className={toolbarButton} onClick={() => askBeforeReplacing("sample")}>
            <RotateCcw className="size-4" />
            Sample
          </Button>
          <Button
            variant="ghost"
            className={cn(toolbarButton, "text-destructive hover:bg-destructive/10 hover:text-destructive")}
            onClick={() => askBeforeReplacing("clear")}
          >
            Clear
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            className="hidden"
            aria-label="Open a Markdown file"
            onChange={handleFileChange}
          />
        </div>
      </header>

      <div role="tablist" aria-label="Editor or preview" className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1 lg:hidden">
        {(["edit", "preview"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            id={`md-tab-${tab}`}
            aria-selected={view === tab}
            aria-controls={`md-panel-${tab}`}
            onClick={() => setView(tab)}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-md text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              view === tab ? "bg-background shadow-sm" : "text-muted-foreground"
            )}
          >
            {tab === "edit" ? <FileText className="size-4" /> : <BookOpen className="size-4" />}
            {tab === "edit" ? "Editor" : "Preview"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <section
          id="md-panel-edit"
          role="tabpanel"
          aria-labelledby="md-tab-edit"
          className={cn("min-w-0 space-y-2", view !== "edit" && "hidden lg:block")}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="hidden items-center gap-2 text-sm font-semibold lg:flex">
              <FileText className="size-4" />
              Editor
            </h2>
            <span className="text-xs text-muted-foreground">{stats}</span>
          </div>
          <VoiceTextarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write your Markdown here…"
            aria-label="Markdown source"
            className="min-h-[55dvh] resize-y font-mono text-base leading-relaxed md:text-sm lg:min-h-[65dvh]"
            spellCheck={false}
          />
        </section>

        <section
          id="md-panel-preview"
          role="tabpanel"
          aria-labelledby="md-tab-preview"
          className={cn("min-w-0 space-y-2", view !== "preview" && "hidden lg:block")}
        >
          <h2 className="hidden items-center gap-2 text-sm font-semibold lg:flex">
            <BookOpen className="size-4" />
            Preview
          </h2>
          <div className="min-h-[55dvh] overflow-auto rounded-lg border border-border/60 bg-background p-4 lg:max-h-[65dvh] lg:min-h-[65dvh]">
            {content.trim() ? (
              <MarkdownContent content={demoteTopHeading(content)} />
            ) : (
              <p className="text-sm text-muted-foreground">
                Nothing to preview yet. Type Markdown in the editor, or open a file.
              </p>
            )}
          </div>
        </section>
      </div>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
            setPendingFile(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "clear"
                ? "Clear the document?"
                : confirm === "open"
                  ? "Replace your text with this file?"
                  : "Replace with the sample?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your current text will be removed. Download or copy it first if you want to keep it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 sm:h-8">Keep my text</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "clear" ? "destructive" : "default"}
              className="h-11 sm:h-8"
              onClick={handleConfirmed}
            >
              {confirm === "clear" ? "Clear" : "Replace"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
