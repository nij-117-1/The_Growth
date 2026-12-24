"use client";

/** Contents, your marks, and search. Shown beside the page on desktop and in a sheet on phones. */
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { compareMarks } from "../lib/geometry";
import type { Mark } from "../types";
import { colorVar } from "./PageMarks";

export type PanelTab = "contents" | "marks" | "search";

interface Heading {
  title: string;
  depth: number;
  page: number;
}

async function readOutline(pdf: PDFDocumentProxy): Promise<Heading[]> {
  type Node = NonNullable<Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>>[number];
  const out: Heading[] = [];
  const visit = async (nodes: Node[], depth: number) => {
    for (const node of nodes) {
      if (out.length >= 500) return;
      try {
        const dest = typeof node.dest === "string" ? await pdf.getDestination(node.dest) : node.dest;
        const ref = dest?.[0];
        if (ref) {
          const index = typeof ref === "number" ? ref : await pdf.getPageIndex(ref);
          out.push({ title: node.title, depth, page: index + 1 });
        }
      } catch {
        // A broken entry is skipped; the rest of the outline still works.
      }
      await visit(node.items as Node[], depth + 1);
    }
  };
  await visit((await pdf.getOutline()) ?? [], 0);
  return out;
}

interface Hit {
  page: number;
  snippet: string;
}

const KIND_LABEL = { highlight: "Highlight", underline: "Underline", strike: "Strikethrough", ink: "Drawing", note: "Note" };

const row = "w-full rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring min-h-11";

interface ReaderPanelProps {
  pdf: PDFDocumentProxy;
  marks: Mark[];
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onJump: (page: number, y?: number) => void;
  onOpenMark: (mark: Mark) => void;
  onDeleteMark: (mark: Mark) => void;
}

export function ReaderPanel({ pdf, marks, tab, onTab, onJump, onOpenMark, onDeleteMark }: ReaderPanelProps) {
  const [outline, setOutline] = useState<Heading[] | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [status, setStatus] = useState("");
  const texts = useRef(new Map<number, string>());
  const run = useRef(0);

  useEffect(() => {
    const runs = run;
    let live = true;
    void readOutline(pdf).then((list) => live && setOutline(list), () => live && setOutline([]));
    return () => {
      live = false;
      runs.current++; // Stops a search that is still running.
    };
  }, [pdf]);

  const search = async () => {
    const needle = query.trim().toLowerCase();
    const id = ++run.current;
    if (!needle) return setHits(null);
    const found: Hit[] = [];
    let anyText = false;
    for (let page = 1; page <= pdf.numPages && found.length < 200; page++) {
      let text = texts.current.get(page);
      if (text === undefined) {
        const content = await (await pdf.getPage(page)).getTextContent();
        text = content.items.map((item) => ("str" in item ? item.str + (item.hasEOL ? " " : "") : "")).join("");
        texts.current.set(page, text);
      }
      if (run.current !== id) return;
      anyText ||= text.trim().length > 0;
      const lower = text.toLowerCase();
      for (let at = lower.indexOf(needle); at >= 0 && found.length < 200; at = lower.indexOf(needle, at + needle.length)) {
        found.push({ page, snippet: text.slice(Math.max(0, at - 40), at + needle.length + 60) });
      }
      if (page % 10 === 0) setStatus(`Searching page ${page} of ${pdf.numPages}`);
    }
    setHits(found);
    setStatus(found.length ? `${found.length} ${found.length === 1 ? "match" : "matches"}` : anyText ? "No matches" : "This PDF has no searchable text. It may be a scan.");
  };

  return (
    <Tabs value={tab} onValueChange={(value) => onTab(value as PanelTab)} className="flex h-full min-h-0 flex-col gap-2 p-3">
      <TabsList className="w-full">
        <TabsTrigger value="contents">Contents</TabsTrigger>
        <TabsTrigger value="marks">Marks ({marks.length})</TabsTrigger>
        <TabsTrigger value="search">Search</TabsTrigger>
      </TabsList>

      <TabsContent value="contents" className="min-h-0 flex-1 overflow-y-auto">
        <form
          className="mb-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const page = Number(new FormData(event.currentTarget).get("page"));
            if (page >= 1 && page <= pdf.numPages) onJump(page);
          }}
        >
          <Input name="page" type="number" inputMode="numeric" min={1} max={pdf.numPages} aria-label="Page number"
            placeholder={`Page 1 to ${pdf.numPages}`} className="h-11 text-base" />
          <Button type="submit" variant="outline" className="h-11">Go</Button>
        </form>
        {outline === null ? (
          <p role="status" className="p-2 text-sm text-muted-foreground">Reading contents...</p>
        ) : outline.length === 0 ? (
          <p className="p-2 text-sm text-muted-foreground">This PDF has no table of contents.</p>
        ) : (
          <ul>
            {outline.map((heading, i) => (
              <li key={i}>
                <button type="button" className={row} style={{ paddingLeft: 8 + heading.depth * 14 }} onClick={() => onJump(heading.page)}>
                  {heading.title} <span className="text-muted-foreground">· {heading.page}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="marks" className="min-h-0 flex-1 overflow-y-auto">
        {marks.length === 0 && (
          <p className="p-2 text-sm text-muted-foreground">
            Nothing marked yet. Select some text to highlight it, or use the pen or note tool.
          </p>
        )}
        <ul className="space-y-1">
          {[...marks].sort(compareMarks).map((mark) => (
            <li key={mark.id} className="flex items-start gap-1 rounded-md border border-border border-l-4" style={{ borderLeftColor: colorVar(mark.color) }}>
              <button type="button" className={row} onClick={() => onOpenMark(mark)}>
                <span className="block text-xs text-muted-foreground">{KIND_LABEL[mark.kind]} · page {mark.page}</span>
                {mark.text && <span className="line-clamp-2">{mark.text}</span>}
                {mark.comment && <span className="line-clamp-2 font-medium">{mark.comment}</span>}
              </button>
              <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Delete ${KIND_LABEL[mark.kind]} on page ${mark.page}`} onClick={() => onDeleteMark(mark)}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </TabsContent>

      <TabsContent value="search" className="min-h-0 flex-1 overflow-y-auto">
        <form
          className="mb-2 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setStatus("Searching...");
            setHits(null);
            void search().catch(() => setStatus("Search failed. Please try again."));
          }}
        >
          <Input type="search" enterKeyHint="search" aria-label="Search in this PDF" placeholder="Search in this PDF"
            value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 text-base" />
          <Button type="submit" variant="outline" className="h-11">Find</Button>
        </form>
        <p role="status" className="px-2 text-sm text-muted-foreground">{status}</p>
        <ul>
          {hits?.map((hit, i) => (
            <li key={i}>
              <button type="button" className={row} onClick={() => onJump(hit.page)}>
                <span className="block text-xs text-muted-foreground">Page {hit.page}</span>
                <span className="line-clamp-2">{hit.snippet}</span>
              </button>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}
