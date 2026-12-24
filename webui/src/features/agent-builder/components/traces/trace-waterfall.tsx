// src/features/agent-builder/components/traces/trace-waterfall.tsx
/**
 * Span tree with a timing bar for each span, like a Langfuse trace view. Pick
 * a span to see its input, output, token usage, and raw attributes.
 */
"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useIsPhone } from "@/features/learning/tutor-chat/hooks/usePhoneViewport";
import { cn } from "@/lib/utils";
import {
  flattenSpans,
  formatCount,
  formatDuration,
  isModelCall,
  prettyValue,
  spanIo,
  spanKind,
  spanKindLabel,
  traceOrigin,
  type TraceSpan,
} from "../../lib/trace-view";
import { useBackLayer } from "../use-back-layer";

interface TraceWaterfallProps {
  spans: TraceSpan[];
  durationMs: number;
}

export function TraceWaterfall({ spans, durationMs }: TraceWaterfallProps) {
  const rows = useMemo(() => flattenSpans(spans), [spans]);
  const origin = useMemo(() => traceOrigin(spans), [spans]);
  const [selectedId, setSelectedId] = useState<string | null>(rows[0]?.span.span_id ?? null);
  const selected = rows.find((row) => row.span.span_id === selectedId)?.span ?? null;
  const inspectorRef = useRef<HTMLDivElement>(null);

  // Phones show the span details in a sheet, so the list keeps its place.
  const isPhone = useIsPhone();
  const [sheetOpen, setSheetOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedIndex = rows.findIndex((row) => row.span.span_id === selectedId);

  const sheetLayer = useBackLayer(() => setSheetOpen(false));

  function selectSpan(id: string) {
    setSelectedId(id);
    if (isPhone) {
      sheetLayer.enter();
      setSheetOpen(true);
      return;
    }
    // Below xl the inspector sits under the list, so bring it into view.
    if (typeof window !== "undefined" && !window.matchMedia("(min-width: 1280px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      inspectorRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="min-w-0 overflow-hidden rounded-lg border bg-card">
        <div className="border-b px-4 py-2.5 text-xs font-medium text-muted-foreground">
          {rows.length} spans
          <span className="md:hidden"> · tap one for details</span>
        </div>
        <ul ref={listRef} className="divide-y md:max-h-[50vh] md:overflow-y-auto xl:max-h-[70vh]">
          {rows.map(({ span, depth }) => {
            const offsetMs = (span.start_time_ns - origin) / 1e6;
            const startPct = durationMs > 0 ? Math.min((offsetMs / durationMs) * 100, 100) : 0;
            const widthPct = durationMs > 0 ? Math.max((span.duration_ms / durationMs) * 100, 0.5) : 0.5;
            const isSelected = span.span_id === selectedId;
            const failed = span.status.code === "ERROR";
            return (
              <li key={span.span_id}>
                <button
                  type="button"
                  data-span-id={span.span_id}
                  onClick={() => selectSpan(span.span_id)}
                  aria-current={isSelected ? "true" : undefined}
                  aria-haspopup={isPhone ? "dialog" : undefined}
                  className={cn(
                    "flex min-h-11 w-full flex-col justify-center gap-1.5 py-2 pr-3 pl-[calc(0.75rem+min(var(--depth),5)*0.5rem)] text-left md:pl-[calc(0.75rem+var(--depth)*1rem)] transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    isSelected && "md:bg-accent",
                  )}
                  style={{ "--depth": depth } as CSSProperties}
                >
                  <span className="flex min-w-0 items-center gap-2 text-xs">
                    <span className="line-clamp-2 min-w-0 break-all font-mono font-medium md:line-clamp-none md:truncate">{span.name}</span>
                    <Badge variant="outline" className="hidden shrink-0 text-[10px] md:inline-flex">
                      {spanKindLabel(span)}
                    </Badge>
                    {failed && <AlertTriangle className="size-3.5 shrink-0 text-destructive" aria-label="Error" />}
                    <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
                      {formatDuration(span.duration_ms)}
                    </span>
                  </span>
                  <span className="flex w-full items-center gap-2">
                  <span className="w-20 shrink-0 truncate text-[11px] leading-none text-muted-foreground md:hidden">{spanKindLabel(span)}</span>
                  <span className="relative h-1.5 min-w-0 flex-1 rounded-full bg-muted">
                    <span
                      className={cn(
                        "absolute inset-y-0 rounded-full",
                        failed ? "bg-destructive/80" : isModelCall(span) ? "bg-violet-500/80" : "bg-primary/70",
                      )}
                      style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                    />
                  </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div ref={inspectorRef} className="min-w-0 scroll-mt-20 max-md:hidden">
        {selected && !isPhone ? <SpanInspector span={selected} origin={origin} /> : null}
      </div>

      <Sheet open={isPhone && sheetOpen && selected !== null} onOpenChange={(open) => !open && sheetLayer.leave()}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="h-[92dvh]! gap-0 rounded-t-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const row = listRef.current?.querySelector<HTMLElement>(`[data-span-id="${selectedId}"]`);
            row?.focus({ preventScroll: true });
            row?.scrollIntoView({ block: "nearest" });
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b py-1 pr-2 pl-4">
            <SheetTitle>
              Span {selectedIndex + 1} of {rows.length}
            </SheetTitle>
            <SheetDescription className="sr-only">Input, output, token usage, and attributes of the selected span.</SheetDescription>
            <Button type="button" variant="ghost" className="size-11" aria-label="Close span details" onClick={() => sheetLayer.leave()}>
              <X aria-hidden="true" />
            </Button>
          </div>
          <div key={selectedId} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {selected ? <SpanInspector span={selected} origin={origin} /> : null}
          </div>
          <div className="flex gap-2 border-t px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1"
              disabled={selectedIndex <= 0}
              onClick={() => setSelectedId(rows[selectedIndex - 1].span.span_id)}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 flex-1"
              disabled={selectedIndex >= rows.length - 1}
              onClick={() => setSelectedId(rows[selectedIndex + 1].span.span_id)}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function SpanInspector({ span, origin }: { span: TraceSpan; origin: number }) {
  const io = spanIo(span);
  const attrs = span.attributes;
  const failed = span.status.code === "ERROR";
  const offsetMs = (span.start_time_ns - origin) / 1e6;
  const inputText = prettyValue(io.input);
  const outputText = prettyValue(io.output);
  // Only a plain-text output (not JSON) can be model prose; JSON stays a raw block.
  const outputIsProse = typeof io.output === "string" && isPlainText(io.output);
  const finish = attrs["gen_ai.response.finish_reasons"];

  return (
    <div className="space-y-4 p-4 md:rounded-lg md:border md:bg-card">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 break-all font-mono text-sm font-semibold">{span.name}</h2>
          <Badge variant="outline">{spanKindLabel(span)}</Badge>
          {failed ? (
            <Badge variant="destructive">Error</Badge>
          ) : (
            <span className="flex items-center gap-1 text-xs text-success">
              <Check className="size-3.5" aria-hidden="true" />
              {span.status.code === "OK" ? "OK" : "Done"}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {spanKind(span)} · starts {formatDuration(offsetMs)} into the trace · runs {formatDuration(span.duration_ms)}
        </p>
        {failed && span.status.message && <p className="text-xs text-destructive">{span.status.message}</p>}
      </div>

      <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
        <Field label="Model" value={span.llm?.model} />
        <Field label="Provider" value={span.llm?.provider} />
        <Field label="Finish" value={finish ? String(finish) : null} />
        <Field label="Input tokens" value={span.llm?.input_tokens != null ? formatCount(span.llm.input_tokens) : null} />
        <Field label="Output tokens" value={span.llm?.output_tokens != null ? formatCount(span.llm.output_tokens) : null} />
        <Field label="Tool" value={attrs["gen_ai.tool.name"] ? String(attrs["gen_ai.tool.name"]) : null} />
      </dl>

      {inputText && <Block title="Input" text={inputText} />}
      {outputText && (outputIsProse ? <ProseBlock title="Output" text={outputText} /> : <Block title="Output" text={outputText} />)}

      {span.events.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium">Events</p>
          <ul className="space-y-1 text-xs text-muted-foreground">
            {span.events.map((event, index) => (
              <li key={`${event.name}-${index}`} className="font-mono">
                {event.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="text-xs">
        <summary className="flex min-h-11 cursor-pointer items-center font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">
          All attributes ({Object.keys(attrs).length})
        </summary>
        <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-muted/60 p-3 font-mono text-xs leading-relaxed max-md:whitespace-pre-wrap max-md:break-all">
          {JSON.stringify(attrs, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-all font-medium md:truncate">{value || "-"}</dd>
    </div>
  );
}

function isPlainText(value: string): boolean {
  try {
    JSON.parse(value);
    return false;
  } catch {
    return true;
  }
}

function Block({ title, text }: { title: string; text: string }) {
  return (
    <details open className="space-y-1.5">
      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">
        {title}
      </summary>
      <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted/60 p-3 font-mono text-xs leading-relaxed">
        {text}
      </pre>
    </details>
  );
}

/** Model prose (a plain-text output) rendered as Markdown, with the same summary as Block. */
function ProseBlock({ title, text }: { title: string; text: string }) {
  return (
    <details open className="space-y-1.5">
      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">
        {title}
      </summary>
      <div className="max-h-96 overflow-auto rounded-md bg-muted/60 p-3 text-sm">
        <MarkdownContent content={text} listen={false} />
      </div>
    </details>
  );
}
