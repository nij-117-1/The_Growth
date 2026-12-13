// src/features/agent-builder/lib/tracing.ts
/**
 * Sends Mastra traces (agent runs, model calls, tool calls) to the OTLP/HTTP
 * trace server. The endpoint comes from OTEL_EXPORTER_OTLP_ENDPOINT (default
 * http://127.0.0.1:4318). Traces are stored there, and the Agent Traces page
 * reads them back from MongoDB.
 */

import { Observability } from "@mastra/observability";
import { OtelExporter } from "@mastra/otel-exporter";

const DEFAULT_ENDPOINT = "http://127.0.0.1:4318";
const SERVICE_NAME = "agent-builder";

let instance: Observability | undefined;

export function getObservability(): Observability {
  if (!instance) {
    const base = (process.env.OTEL_EXPORTER_OTLP_ENDPOINT || DEFAULT_ENDPOINT).replace(/\/+$/, "");
    instance = new Observability({
      configs: {
        default: {
          serviceName: SERVICE_NAME,
          exporters: [
            new OtelExporter({
              provider: { custom: { endpoint: `${base}/v1/traces`, protocol: "http/protobuf" } },
              signals: { traces: true, logs: false },
            }),
          ],
        },
      },
    });
  }
  return instance;
}
