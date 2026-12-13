// src/features/agent-builder/lib/trace-store.ts
/**
 * Reads traces from the MongoDB collection written by the OTLP trace server
 * (Backend/Factory_agents_trace). One document per trace, with its spans.
 * Database is AGENT_TRACE_DB_NAME (default factory-agent-trace), connected with
 * MONGODB_URI.
 *
 * The server's own summary counts every gen_ai span as an LLM call. The totals
 * here come from the spans themselves: a model call has llm.model set.
 */

import { MongoClient, type Db, type Document } from "mongodb";
import type { TraceSpan } from "./trace-view";

const DEFAULT_DB_NAME = "factory-agent-trace";
const TRACES_COLLECTION = "traces";
const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/;

const globalForTraces = globalThis as unknown as { traceDbPromise?: Promise<Db> };

function getDb(): Promise<Db> {
  if (!globalForTraces.traceDbPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is required to read agent traces.");
    const dbName = process.env.AGENT_TRACE_DB_NAME || DEFAULT_DB_NAME;
    globalForTraces.traceDbPromise = MongoClient.connect(uri, { serverSelectionTimeoutMS: 5000 }).then(
      (client) => client.db(dbName),
    );
  }
  return globalForTraces.traceDbPromise;
}

async function collection() {
  return (await getDb()).collection(TRACES_COLLECTION);
}

export interface TraceFilters {
  q?: string;
  agentId?: string;
  service?: string;
  errorsOnly?: boolean;
}

export interface TraceRow {
  trace_id: string;
  name: string;
  service_name: string;
  start_time: string;
  duration_ms: number;
  span_count: number;
  error_count: number;
  agent_name: string | null;
  model_calls: number;
  input_tokens: number;
  output_tokens: number;
}

export interface TraceListResult {
  items: TraceRow[];
  total: number;
  totals: { traces: number; model_calls: number; input_tokens: number; output_tokens: number; errors: number; avg_duration_ms: number };
  services: string[];
}

export interface TraceDetail {
  trace_id: string;
  name: string;
  service_name: string;
  start_time: string;
  end_time: string;
  duration_ms: number;
  span_count: number;
  error_count: number;
  spans: TraceSpan[];
}

/** The root span (no parent). The first span is used if none is marked as root. */
const rootSpan: Document = {
  $ifNull: [
    { $arrayElemAt: [{ $filter: { input: "$spans", as: "s", cond: { $eq: ["$$s.parent_span_id", null] } } }, 0] },
    { $arrayElemAt: ["$spans", 0] },
  ],
};

/** Reads one dotted attribute (e.g. mastra.metadata.agentId) from the root span. */
function rootAttribute(field: string): Document {
  return { $getField: { field, input: { $getField: { field: "attributes", input: rootSpan } } } };
}

function filterMatch(filters: TraceFilters): Document {
  const match: Document = {};
  const q = filters.q?.trim();
  if (q) {
    const pattern = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    match.$or = [{ name: pattern }, { trace_id: pattern }];
  }
  if (filters.service) match.service_name = filters.service;
  if (filters.errorsOnly) match.error_count = { $gt: 0 };
  if (filters.agentId) match.$expr = { $eq: [rootAttribute("mastra.metadata.agentId"), filters.agentId] };
  return match;
}

export async function listTraces(filters: TraceFilters, limit: number, offset: number): Promise<TraceListResult> {
  const col = await collection();

  const rows = await col
    .aggregate([
      { $match: filterMatch(filters) },
      {
        $project: {
          _id: 0,
          trace_id: 1,
          name: 1,
          service_name: 1,
          start_time: 1,
          duration_ms: 1,
          span_count: 1,
          error_count: 1,
          agent_name: { $getField: { field: "mastra.metadata.agentName", input: { $getField: { field: "attributes", input: rootSpan } } } },
          model_calls: {
            $size: { $filter: { input: "$spans", as: "s", cond: { $eq: [{ $type: "$$s.llm.model" }, "string"] } } },
          },
          input_tokens: { $sum: "$spans.llm.input_tokens" },
          output_tokens: { $sum: "$spans.llm.output_tokens" },
        },
      },
      { $sort: { start_time: -1 } },
      {
        $facet: {
          items: [{ $skip: offset }, { $limit: limit }],
          totals: [
            {
              $group: {
                _id: null,
                traces: { $sum: 1 },
                model_calls: { $sum: "$model_calls" },
                input_tokens: { $sum: "$input_tokens" },
                output_tokens: { $sum: "$output_tokens" },
                errors: { $sum: { $cond: [{ $gt: ["$error_count", 0] }, 1, 0] } },
                avg_duration_ms: { $avg: "$duration_ms" },
              },
            },
          ],
        },
      },
    ])
    .toArray();

  const facet = rows[0] ?? { items: [], totals: [] };
  const totals = facet.totals[0] ?? {};
  const services = (await col.distinct("service_name")).filter((s): s is string => typeof s === "string" && s !== "").sort();

  return {
    items: facet.items as TraceRow[],
    total: totals.traces ?? 0,
    totals: {
      traces: totals.traces ?? 0,
      model_calls: totals.model_calls ?? 0,
      input_tokens: totals.input_tokens ?? 0,
      output_tokens: totals.output_tokens ?? 0,
      errors: totals.errors ?? 0,
      avg_duration_ms: totals.avg_duration_ms ?? 0,
    },
    services,
  };
}

export async function getTrace(traceId: string): Promise<TraceDetail | null> {
  if (!TRACE_ID_PATTERN.test(traceId)) return null;
  const col = await collection();
  const doc = await col.findOne({ _id: traceId } as Document, { projection: { _id: 0 } });
  if (!doc) return null;
  // Plain JSON only: BSON values can't be passed to the client waterfall.
  return JSON.parse(JSON.stringify(doc)) as TraceDetail;
}
