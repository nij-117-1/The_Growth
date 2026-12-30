// src/features/utilities/markdown-viewer/components/pages/MarkdownViewerPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Sections" list in the preview heading row (tap to jump, built from the headings, opens as a popover so the two columns stay level), a visible "Saved in this browser" or "Not saved" state beside the word count instead of a toast only, and phone buttons use the Button's built-in 44px touch size (the phone tabs keep an explicit 44px height).
/**
 * Markdown Viewer: edit Markdown and preview the rendered output. Side by
 * side from `lg`; on phones the editor and preview are tabs so each gets the
 * full width. Clear, Sample and Open file ask for confirmation because they
 * replace the document. The text is saved in this browser on every change,
 * and the page says whether that save worked.
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Copy,
  Download,
  FileText,
  ListTree,
  MoreVertical,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { VoiceTextarea } from "@/features/voice";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { Components } from "react-markdown";
import {
  findAnchorTarget,
  frontMatterAsCode,
  outlineFromMarkdown,
} from "../../lib/preview";
import { toast } from "sonner";

const STORAGE_KEY = "tools.markdown-viewer.content.v1";

/** Left padding for each heading level in the Sections list. Literal classes so Tailwind keeps them. */
const INDENT = ["pl-2", "pl-5", "pl-8", "pl-11", "pl-14", "pl-16"] as const;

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

/** The page owns the only <h1>, so a "#" heading keeps its look but is exposed as level 2. */
const previewComponents: Components = {
  // `node` is taken out so it never reaches the DOM.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  h1: ({ node, ...props }) => (
    <h2
      {...props}
      className="mb-4 mt-8 scroll-m-20 text-2xl font-bold tracking-tight text-foreground first:mt-0"
    />
  ),
};

function countWords(text: string) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/** `owner` scopes the browser copy to the signed-in user, so the next user of the same browser does not see it. */
export function MarkdownViewerPage({ owner }: { owner: string }) {
  const storageKey = `${STORAGE_KEY}:${owner}`;
  const [content, setContent] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [confirm, setConfirm] = useState<"clear" | "sample" | "open" | null>(
    null,
  );
  const [pendingFile, setPendingFile] = useState<{
    text: string;
    name: string;
  } | null>(null);
  const [fileName, setFileName] = useState("document.md");
  const [saveError, setSaveError] = useState(false);
  const saveFailed = useRef(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const outline = useMemo(
    () => outlineFromMarkdown(frontMatterAsCode(content)),
    [content],
  );

  useEffect(() => {
    // Hydration pattern: reading a client store into state after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = window.localStorage.getItem(storageKey);
      setContent(saved !== null ? saved : SAMPLE);
    } catch {
      setContent(SAMPLE);
    }
    setHydrated(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [storageKey]);

  // Every change goes through here, so the save result is known at once and no effect has to set state.
  const updateContent = (text: string) => {
    setContent(text);
    try {
      window.localStorage.setItem(storageKey, text);
      saveFailed.current = false;
      setSaveError(false);
    } catch {
      // Say so on screen, and with one toast per failure, so the user copies or downloads the text.
      if (!saveFailed.current) {
        toast.error(
          "Could not save in this browser. Copy or download your text to keep it.",
        );
      }
      saveFailed.current = true;
      setSaveError(true);
    }
  };

  // Jump to the nth heading of the rendered preview. The outline and the preview read the same text.
  const jumpToSection = (index: number) => {
    const headings = previewRef.current?.querySelectorAll(
      "h1, h2, h3, h4, h5, h6",
    );
    const target = headings?.item(index);
    target?.scrollIntoView({ block: "start" });
  };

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
    updateContent(text);
    setFileName(name);
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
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

  // Table-of-contents links such as "[Setup](#setup)": headings have no ids, so find them by text.
  const handlePreviewClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const link = (event.target as HTMLElement).closest("a");
    const href = link?.getAttribute("href");
    if (!href?.startsWith("#")) return;
    const target = findAnchorTarget(event.currentTarget, href.slice(1));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ block: "start" });
  };

  const toolbarButton = "h-8";
  const menuItem = "min-h-11 gap-2 px-3";
  const stats = `${countWords(content)} words · ${content.length} chars`;
  const saveStatus = !hydrated
    ? ""
    : saveError
      ? "Not saved in this browser"
      : "Saved in this browser";

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Markdown Viewer
          </h1>
          <p className="max-w-md text-sm text-muted-foreground xl:max-w-2xl">
            Read a Markdown file properly formatted, or write one and check how
            it looks. Your document stays in this browser.
          </p>
        </div>
        <div
          className="hidden lg:flex lg:shrink-0 lg:flex-nowrap lg:items-center lg:gap-2"
          role="group"
          aria-label="Document actions"
        >
          <Button
            variant="outline"
            className={toolbarButton}
            onClick={handleUploadClick}
          >
            <Upload className="size-4" />
            Open file
          </Button>
          <Button
            variant="outline"
            className={toolbarButton}
            onClick={handleDownload}
          >
            <Download className="size-4" />
            Download
          </Button>
          <Button
            variant="outline"
            className={toolbarButton}
            onClick={handleCopy}
          >
            <Copy className="size-4" />
            Copy
          </Button>
          <Button
            variant="ghost"
            className={toolbarButton}
            onClick={() => askBeforeReplacing("sample")}
          >
            <RotateCcw className="size-4" />
            Sample
          </Button>
          <Button
            variant="ghost"
            className={cn(
              toolbarButton,
              "text-destructive hover:bg-destructive/10 hover:text-destructive",
            )}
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

      {/* Phones and tablets: one row with the view switch, Open file and the other actions. */}
      <div className="flex items-center gap-2 lg:hidden">
        <div
          role="tablist"
          aria-label="Editor or preview"
          className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-lg bg-muted p-1"
        >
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
                view === tab
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {tab === "edit" ? (
                <FileText className="size-4 max-sm:hidden" />
              ) : (
                <BookOpen className="size-4 max-sm:hidden" />
              )}
              {tab === "edit" ? "Editor" : "Preview"}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          className="shrink-0 gap-1.5"
          onClick={handleUploadClick}
          aria-label="Open file"
        >
          <Upload className="size-4" />
          Open
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="shrink-0"
              aria-label="More document actions"
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem className={menuItem} onSelect={handleCopy}>
              <Copy />
              Copy
            </DropdownMenuItem>
            <DropdownMenuItem className={menuItem} onSelect={handleDownload}>
              <Download />
              Download
            </DropdownMenuItem>
            <DropdownMenuItem
              className={menuItem}
              onSelect={() => askBeforeReplacing("sample")}
            >
              <RotateCcw />
              Sample
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className={menuItem}
              variant="destructive"
              onSelect={() => askBeforeReplacing("clear")}
            >
              <Trash2 />
              Clear
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <section
          id="md-panel-edit"
          role="tabpanel"
          aria-labelledby="md-tab-edit"
          className={cn(
            "min-w-0 space-y-2",
            view !== "edit" && "hidden lg:block",
          )}
        >
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 className="hidden items-center gap-2 text-sm font-semibold lg:flex">
              <FileText className="size-4" />
              Editor
            </h2>
            <span className="text-right text-xs text-muted-foreground">
              {stats}
              {saveStatus && (
                <>
                  {" · "}
                  <span
                    className={cn(saveError && "font-medium text-destructive")}
                  >
                    {saveStatus}
                  </span>
                </>
              )}
            </span>
          </div>
          <VoiceTextarea
            value={content}
            onChange={(event) => updateContent(event.target.value)}
            placeholder="Write your Markdown here…"
            readOnly={!hydrated}
            dir="auto"
            aria-label="Markdown source"
            className="field-sizing-fixed h-[55dvh] resize-y font-mono text-base leading-relaxed lg:h-[65dvh] lg:text-sm"
            spellCheck={false}
          />
        </section>

        <section
          id="md-panel-preview"
          role="tabpanel"
          aria-labelledby="md-tab-preview"
          className={cn(
            "min-w-0 space-y-2",
            view !== "preview" && "hidden lg:block",
          )}
        >
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h2 className="hidden items-center gap-2 text-sm font-semibold lg:flex">
              <BookOpen className="size-4" />
              Preview
            </h2>
            {hydrated && outline.length > 0 && (
              // Opens as a popover so the preview keeps the editor's height.
              <details className="group relative ml-auto">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-2 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:min-h-8 [&::-webkit-details-marker]:hidden">
                  <ListTree className="size-4" aria-hidden="true" />
                  Sections
                  <span className="font-normal text-muted-foreground">
                    ({outline.length})
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  >
                    ▾
                  </span>
                </summary>
                <ol
                  aria-label="Sections in this document"
                  className="absolute right-0 top-full z-20 mt-1 max-h-72 w-72 max-w-[calc(100vw-2rem)] space-y-0.5 overflow-auto rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-md"
                >
                  {outline.map((item) => (
                    <li key={item.index}>
                      <button
                        type="button"
                        onClick={(event) => {
                          // Close the list so the jumped-to section is visible.
                          event.currentTarget
                            .closest("details")
                            ?.removeAttribute("open");
                          jumpToSection(item.index);
                        }}
                        className={cn(
                          "flex min-h-11 w-full items-center rounded-md px-2 text-left text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:min-h-8",
                          INDENT[Math.min(item.level, 6) - 1],
                        )}
                      >
                        <span className="truncate">{item.text}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
          <div
            ref={previewRef}
            role="region"
            aria-label="Preview"
            tabIndex={0}
            onClick={handlePreviewClick}
            className="min-h-[55dvh] overflow-auto rounded-lg border border-border/60 bg-background p-4 outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-[65dvh]"
          >
            {!hydrated ? (
              <p role="status" className="text-sm text-muted-foreground">
                Loading your document…
              </p>
            ) : content.trim() ? (
              // One continuous document: the card layout would split it and fold "###" sections away.
              <MarkdownContent
                content={frontMatterAsCode(content)}
                layout="prose"
                size="base"
                dir="auto"
                ariaLabel="Rendered document"
                components={previewComponents}
              />
            ) : (
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Type or paste Markdown, or open a .md file, to read it
                  formatted here. For example:
                </p>
                <pre className="rounded-md bg-muted p-3 font-mono text-xs">
                  {"## Trip plan\n- [x] Book train\n- [ ] Pack **charger**"}
                </pre>
                <Button
                  variant="outline"
                  onClick={() => replaceDocument(SAMPLE)}
                >
                  Show the sample document
                </Button>
              </div>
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
              Your current text will be removed. Download or copy it first if
              you want to keep it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my text</AlertDialogCancel>
            <AlertDialogAction
              variant={confirm === "clear" ? "destructive" : "default"}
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
