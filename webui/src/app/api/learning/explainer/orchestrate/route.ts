// src/app/api/learning/explainer/orchestrate/route.ts
/**
 * SSE endpoint for the "Orchestrated Journey" tool (POST /api/learning/explainer/orchestrate).
 * Runs in the webui: the signed-in user's model generates the plan and each chapter, and
 * the events are sent as "data: <json>" lines. The client hook reads plan/chapter/done/error.
 */
import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { streamAtoZJourney, type JourneyEvent } from "@/features/learning/explainer/lib/journey";
import { OrchestratorRequestSchema, type OrchestratorRequest } from "@/features/learning/explainer/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function errorResponse(message: string, status: number): Response {
  const body: JourneyEvent = { event: "error", data: message };
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let payload: OrchestratorRequest;
  try {
    payload = OrchestratorRequestSchema.parse(await request.json());
  } catch {
    return errorResponse("Invalid request body.", 400);
  }

  let llm: Awaited<ReturnType<typeof getLlmForCurrentUser>>;
  try {
    llm = await getLlmForCurrentUser();
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return errorResponse(error.message, 409);
    throw error;
  }

  const events = streamAtoZJourney(llm, payload.topic, payload.expertise ?? "Undergraduate", () => request.signal.aborted);

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const next = await events.next();
      if (next.done) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(next.value)}\n\n`));
    },
    async cancel() {
      await events.return(undefined);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
