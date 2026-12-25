/**
 * POST streams a test reply from an agent draft that has not been saved. It runs the draft's
 * instructions, model, and skills only. Tools and sub-agents are left out on purpose, so a
 * test can never run a tool without the approval rules of a saved agent. Nothing is stored:
 * no thread, no memory, no trace.
 */
import { handleChatStream } from "@mastra/ai-sdk";
import { Mastra } from "@mastra/core";
import { Agent } from "@mastra/core/agent";
import { createSkill } from "@mastra/core/skills";
import { createUIMessageStreamResponse } from "ai";
import { NextResponse } from "next/server";
import { getAgent } from "@/features/agent-builder/lib/agent-store";
import { resolveModelFields } from "@/features/agent-builder/lib/model-fields";
import { parseSkills } from "@/features/agent-builder/lib/parse-skills";
import { ADMIN_ONLY_ERROR, agentAdmin } from "@/features/agent-builder/lib/admin";
import { currentUsername } from "@/features/agent-builder/lib/session";

const MAX_MESSAGES = 30;
const MAX_BODY_CHARS = 500_000;
const PREVIEW_ID = "preview";

function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: Request) {
  const username = await currentUsername();
  if (!username) return fail("Unauthorized", 401);
  if (!(await agentAdmin())) return fail(ADMIN_ONLY_ERROR, 403);

  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return fail("This test conversation is too long. Reset it and try again.", 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail("The request is malformed.");
  }

  const instructions = String(body.instructions ?? "").trim();
  if (!instructions) return fail("Write instructions first, then test.");
  const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  if (messages.length === 0) return fail("Send a message to test.");

  const current = body.agentId ? await getAgent(String(body.agentId)) : undefined;
  const model = await resolveModelFields(username, String(body.profileId ?? ""), current);
  if (typeof model === "string") return fail(model);

  const skills = parseSkills(JSON.stringify(body.skills ?? []));
  if (typeof skills === "string") return fail(skills);

  const agent = new Agent({
    id: PREVIEW_ID,
    name: String(body.name ?? "").trim() || "Draft agent",
    instructions,
    model: {
      providerId: "custom",
      modelId: model.model,
      url: model.baseUrl,
      apiKey: model.apiKey || current?.apiKey || "",
    },
    skills: skills.map((skill) => createSkill(skill)),
  });

  const stream = await handleChatStream({
    mastra: new Mastra({ agents: { [PREVIEW_ID]: agent } }),
    agentId: PREVIEW_ID,
    version: "v7",
    params: { messages },
  });

  return createUIMessageStreamResponse({ stream });
}
