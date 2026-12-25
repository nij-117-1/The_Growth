/**
 * POST streams a test reply from an agent draft that has not been saved. It runs the draft's
 * instructions, model, and skills only. Tools and sub-agents are left out on purpose, so a
 * test can never run a tool without the approval rules of a saved agent. Nothing is stored:
 * no thread, no memory, no trace. Personal drafts (kind "personal") are open to any signed-in user.
 */
import { handleChatStream } from "@mastra/ai-sdk";
import { Mastra } from "@mastra/core";
import { Agent } from "@mastra/core/agent";
import { createSkill } from "@mastra/core/skills";
import { createUIMessageStreamResponse } from "ai";
import { NextResponse } from "next/server";
import { getAgent, type SkillConfig } from "@/features/agent-builder/lib/agent-store";
import { EMPTY_PERSONAL_DRAFT, PERSONAL_LIMITS } from "@/features/agent-builder/lib/personal-model";
import { personalConfig } from "@/features/agent-builder/lib/resolve-agent";
import { takeAiCallSlot } from "@/features/ai/lib/llm";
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
  const raw = await req.text();
  if (raw.length > MAX_BODY_CHARS) return fail("This test conversation is too long. Reset it and try again.", 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return fail("The request is malformed.");
  }

  // A personal draft runs on the user's own chat model with instructions only, so any signed-in
  // user may test one. Everything else uses shared agent settings and needs an administrator.
  const personal = body.kind === "personal";
  if (!personal && !(await agentAdmin())) return fail(ADMIN_ONLY_ERROR, 403);

  const instructions = String(body.instructions ?? "").trim();
  if (!instructions) return fail("Write instructions first, then test.");
  const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : [];
  if (messages.length === 0) return fail("Send a message to test.");

  let model: { model: string; url: string; apiKey: string };
  let skills: SkillConfig[] = [];
  if (personal) {
    if (instructions.length > PERSONAL_LIMITS.systemPromptChars) return fail("The instructions are too long.");
    try {
      takeAiCallSlot(username);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Too many requests. Try again shortly.", 429);
    }
    // The same resolution as a saved personal agent in chat.
    const config = await personalConfig(
      { ...EMPTY_PERSONAL_DRAFT, id: PREVIEW_ID, model: String(body.model ?? "").trim(), createdAt: "", updatedAt: "" },
      username,
    );
    if (!config.model) return fail("No AI model is set up. Add one in Settings > AI.");
    model = { model: config.model, url: config.baseUrl, apiKey: config.apiKey };
  } else {
    const current = body.agentId ? await getAgent(String(body.agentId)) : undefined;
    const fields = await resolveModelFields(username, String(body.profileId ?? ""), current);
    if (typeof fields === "string") return fail(fields);
    model = { model: fields.model, url: fields.baseUrl, apiKey: fields.apiKey || current?.apiKey || "" };
    const parsed = parseSkills(JSON.stringify(body.skills ?? []));
    if (typeof parsed === "string") return fail(parsed);
    skills = parsed;
  }

  const agent = new Agent({
    id: PREVIEW_ID,
    name: String(body.name ?? "").trim() || "Draft agent",
    instructions,
    model: {
      providerId: "custom",
      modelId: model.model,
      url: model.url,
      apiKey: model.apiKey,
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
