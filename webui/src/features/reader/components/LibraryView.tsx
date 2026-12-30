"use client";

/** The library: add PDFs, find them, and continue reading. */
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FileText, MoreVertical, Star, Upload } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { deleteDocument, renameDocument, starDocument, type ActionResult } from "../actions/reader";
import { pickContinue, readPercent } from "../lib/continue";
import type { DocMeta } from "../types";
import { DownloadItems } from "./DownloadItems";

function upload(file: File, onProgress: (fraction: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/reader/documents");
    request.setRequestHeader("Content-Type", "application/pdf");
    request.setRequestHeader("x-doc-title", encodeURIComponent(file.name.replace(/\.pdf$/i, "")));
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    request.onerror = () => reject(new Error("No connection. Please try again."));
    request.onload = () => {
      let body: { id?: string; error?: string } = {};
      try {
        body = JSON.parse(request.responseText);
      } catch {
        // A proxy error page is not JSON.
      }
      if (request.status === 201 && body.id) resolve(body.id);
      else reject(new Error(body.error ?? `Upload failed (${request.status}).`));
    };
    request.send(file);
  });
}

const mb = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/**
 * The document you were reading last, with the place you left off. The whole card opens it: the title
 * is the one link (same accessible name as in the grid), and the star and more buttons sit above it.
 */
function ContinueCard({ doc, actions }: { doc: DocMeta; actions: ReactNode }) {
  const percent = readPercent(doc);
  const done = percent >= 100;
  const position = [`Page ${doc.page}${doc.pages ? ` of ${doc.pages}` : ""}`, `${percent}% read`,
    doc.markCount ? `${doc.markCount} ${doc.markCount === 1 ? "mark" : "marks"}` : ""].filter(Boolean).join(" · ");
  return (
    <section aria-labelledby="continue-heading" className="relative flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground focus-within:ring-2 focus-within:ring-ring hover:bg-accent/40 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <FileText className="mt-0.5 size-8 shrink-0 text-muted-foreground max-sm:hidden" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 id="continue-heading" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {done ? "Last document, finished" : "Continue reading"}
          </h2>
          {/* The link stretches over the card; the buttons sit above it. */}
          <Link href={`/learn/reader/${doc.id}`} className="line-clamp-2 font-medium break-words outline-none after:absolute after:inset-0">
            {doc.title}
          </Link>
          <p className="text-xs text-muted-foreground">{position}</p>
          <Progress value={percent} aria-label={`${percent}% read`} className="h-1.5" />
        </div>
        <div className="relative z-10 flex shrink-0 gap-1">{actions}</div>
      </div>
      <span aria-hidden="true" className={cn(buttonVariants(), "pointer-events-none h-11 w-full sm:w-auto sm:shrink-0")}>
        {done ? "Read again" : "Continue"}
      </span>
    </section>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the last document you opened leads as a
// "Continue reading" card, and the grid of other documents follows it. Search and Starred show a flat list.
export function LibraryView({ docs, maxBytes, canAdd = true }: { docs: DocMeta[]; maxBytes: number; canAdd?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [starred, setStarred] = useState(false);
  const [sending, setSending] = useState<{ name: string; fraction: number } | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [renaming, setRenaming] = useState<DocMeta | null>(null);
  const [deleting, setDeleting] = useState<DocMeta | null>(null);
  const [, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  // Coming back from the reader, show the new reading position.
  useEffect(() => router.refresh(), [router]);

  const act = (work: Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await work;
      if (!result.ok) toast.error(result.error);
    });

  const add = async (files: FileList | null) => {
    const list = [...(files ?? [])];
    if (!list.length || sending) return;
    setError("");
    let last = "";
    for (const file of list) {
      try {
        if (file.size > maxBytes) throw new Error(`it is larger than ${mb(maxBytes)}.`);
        setSending({ name: file.name, fraction: 0 });
        last = await upload(file, (fraction) => setSending({ name: file.name, fraction }));
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? e.message : "upload failed."}`);
      }
    }
    setSending(null);
    if (input.current) input.current.value = "";
    if (list.length === 1 && last) router.push(`/learn/reader/${last}`);
    else router.refresh();
  };

  const needle = query.trim().toLowerCase();
  const shown = docs.filter((doc) => (!starred || doc.starred) && doc.title.toLowerCase().includes(needle));
  const pick = () => input.current?.click();

  /** Star and more actions for one document, shared by the resume card and the grid. */
  const actionButtons = (doc: DocMeta) => (
    <>
      <Button variant="ghost" size="icon" className="size-11" aria-label={`Star ${doc.title}`} aria-pressed={doc.starred}
        onClick={() => act(starDocument(doc.id, !doc.starred))}>
        <Star className={cn("size-4", doc.starred && "fill-current text-primary")} />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11" aria-label={`More actions for ${doc.title}`}>
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11" onSelect={() => setRenaming(doc)}>Rename</DropdownMenuItem>
          <DownloadItems id={doc.id} title={doc.title} />
          <DropdownMenuItem className="min-h-11 text-destructive" onSelect={() => setDeleting(doc)}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
  // The resume card shows only in the plain list. A search or Starred filter shows every match.
  const resume = needle || starred ? null : pickContinue(docs);
  const others = resume ? shown.filter((doc) => doc.id !== resume.id) : shown;

  return (
    <div
      className={cn("space-y-4 rounded-xl", dragging && "outline-2 outline-dashed outline-primary")}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void add(e.dataTransfer.files);
      }}
    >
      <input ref={input} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => void add(e.target.files)} />
      <div className="flex flex-wrap items-center gap-2">
        {docs.length > 0 && (
          <>
            <Input type="search" aria-label="Search your library" placeholder="Search your library" value={query}
              onChange={(e) => setQuery(e.target.value)} className="h-11 min-w-0 flex-1 text-base sm:max-w-sm" />
            <Button variant={starred ? "secondary" : "outline"} className="h-11" aria-pressed={starred} onClick={() => setStarred(!starred)}>
              <Star className={cn("size-4", starred && "fill-current")} /> Starred
            </Button>
            <Button className="h-11 sm:ml-auto max-sm:w-full" disabled={Boolean(sending)} onClick={pick}>
              <Upload className="size-4" /> Add PDF
            </Button>
          </>
        )}
      </div>

      {sending && (
        <div role="status" className="space-y-1 text-sm">
          <p className="truncate">Adding {sending.name}: {Math.round(sending.fraction * 100)}%</p>
          <Progress value={sending.fraction * 100} />
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {docs.length === 0 ? (
        <Card className="items-center gap-3 border-dashed px-6 py-12 text-center">
          <FileText className="size-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-lg font-semibold">Your library is empty</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add a paper, book or course PDF. Highlight it, write in the margin, and pick up where you left off on any device.
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            For example, a journal paper for this week: select a sentence, tap the highlighter, then add a comment.
          </p>
          {canAdd ? (
            <>
              <Button className="h-11" disabled={Boolean(sending)} onClick={pick}><Upload className="size-4" /> Add PDF</Button>
              <p className="text-xs text-muted-foreground">Or drop files here. Up to {Math.round(maxBytes / 1024 / 1024)} MB each, visible only to you.</p>
            </>
          ) : (
            <>
              <p className="max-w-sm text-sm text-muted-foreground">
                A PDF is filed under the subject you have open. Choose a subject on Learn first, then come back to add one.
              </p>
              <Link href="/learn" className={cn(buttonVariants(), "h-11")}>Choose a subject on Learn</Link>
            </>
          )}
        </Card>
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">Nothing matches. Clear the search or the Starred filter.</p>
      ) : (
        <div className="space-y-4">
          {resume && <ContinueCard doc={resume} actions={actionButtons(resume)} />}
          {others.length > 0 && (
            <div className="space-y-2">
              {resume && <h2 className="text-sm font-medium text-muted-foreground">Library</h2>}
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {others.map((doc) => {
                const percent = doc.pages && doc.openedAt ? Math.round((doc.page / doc.pages) * 100) : 0;
                return (
                  <li key={doc.id}>
                    <Card className="relative h-full flex-row items-start gap-3 p-3 focus-within:ring-2 focus-within:ring-ring hover:bg-accent/40">
                      <FileText className="mt-1 size-8 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <div className="min-w-0 flex-1 space-y-1">
                        {/* The link stretches over the card; the buttons sit above it. */}
                        <Link href={`/learn/reader/${doc.id}`} className="line-clamp-2 font-medium break-words outline-none after:absolute after:inset-0">
                          {doc.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {[doc.openedAt ? `Page ${doc.page}${doc.pages ? ` of ${doc.pages}` : ""}` : "Not opened yet",
                            mb(doc.size), doc.markCount ? `${doc.markCount} marks` : ""].filter(Boolean).join(" · ")}
                        </p>
                        <Progress value={percent} aria-label={`${percent}% read`} className="h-1" />
                      </div>
                      <div className="relative z-10 flex flex-col">
                        {actionButtons(doc)}
                      </div>
                    </Card>
                  </li>
                );
              })}
              </ul>
            </div>
          )}
        </div>
      )}

      <Dialog open={Boolean(renaming)} onOpenChange={(open) => !open && setRenaming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename</DialogTitle>
            <DialogDescription>Only the name in your library changes.</DialogDescription>
          </DialogHeader>
          <form className="flex gap-2" onSubmit={(e) => {
            e.preventDefault();
            const title = String(new FormData(e.currentTarget).get("title") ?? "").trim();
            if (renaming && title) act(renameDocument(renaming.id, title));
            setRenaming(null);
          }}>
            <Input name="title" aria-label="Title" defaultValue={renaming?.title} maxLength={200} required className="h-11 text-base" />
            <Button type="submit" className="h-11">Save</Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The PDF and its {deleting?.markCount ?? 0} marks are removed for good. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && act(deleteDocument(deleting.id))}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
