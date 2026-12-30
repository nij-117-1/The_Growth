// src/features/agent-builder/components/traces/trace-list.tsx
/**
 * Trace dashboard: totals for the filtered traces, a filter bar, and a table
 * of traces that links to each trace's detail page. Filters use a plain GET
 * form, so the page stays server-rendered and the URL holds the state.
 */
import Link from "next/link";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { TraceListResult } from "../../lib/trace-store";
import { formatCount, formatDuration } from "../../lib/trace-view";
import { PhoneFilters } from "./phone-disclosure";

export interface TraceFilterValues {
  q: string;
  agentId: string;
  service: string;
  errorsOnly: boolean;
}

interface TraceListProps {
  result: TraceListResult;
  filters: TraceFilterValues;
  agents: { id: string; name: string }[];
  page: number;
  limit: number;
}

function buildHref(filters: TraceFilterValues, page: number) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.agentId) params.set("agent", filters.agentId);
  if (filters.service) params.set("service", filters.service);
  if (filters.errorsOnly) params.set("errors", "1");
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/agent-builder/traces?${query}` : "/agent-builder/traces";
}

const inputClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-xs md:h-9 md:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: an errors callout that leads to the failing traces, and an empty state that explains when filters hide every trace.
export function TraceList({ result, filters, agents, page, limit }: TraceListProps) {
  const { totals } = result;
  const pages = Math.max(1, Math.ceil(result.total / limit));
  const activeFilters = [filters.agentId, filters.service, filters.errorsOnly].filter(Boolean).length;
  const filtered = activeFilters > 0 || filters.q !== "";
  const stats = [
    { label: "Traces", value: formatCount(totals.traces) },
    { label: "Model calls", value: formatCount(totals.model_calls) },
    { label: "Input tokens", value: formatCount(totals.input_tokens) },
    { label: "Output tokens", value: formatCount(totals.output_tokens) },
    { label: "Errors", value: formatCount(totals.errors) },
    { label: "Avg duration", value: totals.traces ? formatDuration(totals.avg_duration_ms) : "-" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2 md:grid-cols-2 md:gap-3 xl:grid-cols-6">
        {stats.map((stat) => (
          <Card key={stat.label} className="gap-0 py-2 md:gap-2 md:py-4">
            <CardHeader className="px-2 md:px-4">
              <CardTitle className="text-xs font-medium text-muted-foreground">{stat.label}</CardTitle>
            </CardHeader>
            <CardContent className="px-2 md:px-4">
              <p className="break-all text-sm font-semibold tabular-nums min-[360px]:text-base md:break-normal md:text-xl">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Keyed so the fields reset when the clear link changes the URL. */}
      <form key={buildHref(filters, 1)} method="get" className="grid gap-3 md:flex md:flex-wrap md:items-end">
        <PhoneFilters
          activeCount={activeFilters}
          search={
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-muted-foreground md:min-w-56">
              Search
              <input
                name="q"
                inputMode="search"
                enterKeyHint="search"
                defaultValue={filters.q}
                placeholder="Trace name or ID"
                className={`${inputClass} font-normal text-foreground`}
              />
            </label>
          }
        >
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Agent
            <select name="agent" defaultValue={filters.agentId} className={`${inputClass} font-normal text-foreground`}>
              <option value="">All agents</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Source
            <select name="service" defaultValue={filters.service} className={`${inputClass} font-normal text-foreground`}>
              <option value="">All sources</option>
              {result.services.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm md:min-h-9">
            <input name="errors" value="1" type="checkbox" defaultChecked={filters.errorsOnly} className="size-5 accent-primary md:size-4" />
            Errors only
          </label>
          <Button type="submit" className="h-11 md:h-8">
            Apply
          </Button>
        </PhoneFilters>
      </form>

      {totals.errors > 0 && !filters.errorsOnly && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <p>
            <span className="font-medium">
              {formatCount(totals.errors)} {totals.errors === 1 ? "trace" : "traces"} in this list {totals.errors === 1 ? "has" : "have"} errors.
            </span>{" "}
            <span className="text-muted-foreground">Start with those.</span>
          </p>
          <Link
            href={buildHref({ ...filters, errorsOnly: true }, 1)}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 md:h-8")}
          >
            Show errors only
          </Link>
        </div>
      )}

      {filtered && (
        <Link href="/agent-builder/traces" className="!mt-2 flex min-h-11 items-center justify-center text-sm font-medium text-primary underline-offset-4 hover:underline md:min-h-8 md:justify-start">
          Clear search and filters
        </Link>
      )}

      {result.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center">
          <Activity className="size-7 text-muted-foreground/60" aria-hidden="true" />
          {filtered ? (
            <>
              <p className="text-sm font-medium">No traces match these filters</p>
              <p className="max-w-md text-xs text-muted-foreground">Try a shorter search, or clear the filters to see every trace.</p>
              <Link href="/agent-builder/traces" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-1 h-11 md:h-8")}>
                Clear search and filters
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">No traces yet</p>
              <p className="max-w-md text-xs text-muted-foreground">
                Chat with an agent and its run appears here: the agent, each model call, and each tool call, with timings and tokens.
              </p>
              <p className="max-w-md rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                Example: <span className="font-mono text-foreground">Tutor</span> · 3 model calls · 2.10 s · OK
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Traces are sent to the OTLP trace server (OTEL_EXPORTER_OTLP_ENDPOINT), which stores them in MongoDB.
              </p>
            </>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 lg:hidden">
          {result.items.map((trace) => (
            <li key={trace.trace_id}>
              <Link
                href={`/agent-builder/traces/${trace.trace_id}`}
                className="block space-y-2 rounded-lg border bg-card p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="min-w-0 break-all font-mono text-sm font-medium">{trace.name}</span>
                  {trace.error_count > 0 ? (
                    <Badge variant="destructive">{trace.error_count} error{trace.error_count > 1 ? "s" : ""}</Badge>
                  ) : (
                    <Badge variant="outline">OK</Badge>
                  )}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {trace.agent_name ?? trace.service_name} · {new Date(trace.start_time).toLocaleString()}
                </span>
                <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground">
                  <span>{formatDuration(trace.duration_ms)}</span>
                  <span>{trace.model_calls} model call{trace.model_calls === 1 ? "" : "s"}</span>
                  <span>{formatCount(trace.input_tokens)} / {formatCount(trace.output_tokens)} tokens</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {result.items.length > 0 && (
        <div className="hidden overflow-x-auto rounded-lg border lg:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Started</TableHead>
                <TableHead>Trace</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="text-right">Model calls</TableHead>
                <TableHead className="text-right">Tokens in / out</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {result.items.map((trace) => (
                <TableRow key={trace.trace_id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(trace.start_time).toLocaleString()}
                  </TableCell>
                  <TableCell className="max-w-72">
                    <Link
                      href={`/agent-builder/traces/${trace.trace_id}`}
                      className="block truncate font-mono text-xs font-medium text-primary hover:underline"
                    >
                      {trace.name}
                    </Link>
                    <span className="block truncate font-mono text-xs text-muted-foreground">{trace.trace_id}</span>
                  </TableCell>
                  <TableCell className="text-xs">
                    {trace.agent_name ?? <span className="text-muted-foreground">-</span>}
                    <span className="block text-xs text-muted-foreground">{trace.service_name}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-xs">{formatDuration(trace.duration_ms)}</TableCell>
                  <TableCell className="text-right tabular-nums text-xs">{trace.model_calls}</TableCell>
                  <TableCell className="text-right tabular-nums text-xs">
                    {formatCount(trace.input_tokens)} / {formatCount(trace.output_tokens)}
                  </TableCell>
                  <TableCell>
                    {trace.error_count > 0 ? (
                      <Badge variant="destructive">{trace.error_count} error{trace.error_count > 1 ? "s" : ""}</Badge>
                    ) : (
                      <Badge variant="outline">OK</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {result.total > limit && (
        <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground md:flex-row md:justify-between">
          <span>
            Page {page} of {pages} · {formatCount(result.total)} traces
          </span>
          <div className="flex w-full gap-2 md:w-auto">
            <Link
              href={buildHref(filters, page - 1)}
              aria-disabled={page <= 1}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 flex-1 md:h-8 md:flex-none", page <= 1 && "pointer-events-none opacity-50")}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Link>
            <Link
              href={buildHref(filters, page + 1)}
              aria-disabled={page >= pages}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 flex-1 md:h-8 md:flex-none", page >= pages && "pointer-events-none opacity-50")}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
