// src/app/(authenticated)/agent-builder/setup/new/page.tsx
/**
 * Build a new agent. It can start from a template (?template=), a saved prompt
 * (?prompt=) or a saved skill (?skill=). Everyone can make their own agent; the shared
 * library and agents for everyone are for administrators.
 */
import { AgentEditor, type AgentSeed } from "@/features/agent-builder/components/editor/agent-editor";
import { loadEditorData, loadModelChoices } from "@/features/agent-builder/lib/editor-data";
import { INSTRUCTION_TEMPLATES } from "@/features/agent-builder/lib/instruction-templates";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { hasAdminRole } from "@/features/auth/lib/policy";

export const dynamic = "force-dynamic";

export default async function NewAgentPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; prompt?: string; skill?: string; persona?: string }>;
}) {
  const isAdmin = hasAdminRole((await validateIdentity()).groups);
  const params = await searchParams;
  const data = isAdmin ? await loadEditorData() : { models: await loadModelChoices(), candidates: [], prompts: [], skillLibrary: [] };

  const template = INSTRUCTION_TEMPLATES.find((item) => item.label === params.template);
  const prompt = data.prompts.find((item) => item.id === params.prompt);
  const skill = data.skillLibrary.find((item) => item.id === params.skill);
  const seed: AgentSeed | undefined =
    template || prompt || skill
      ? {
          instructions: prompt?.content ?? template?.text,
          description: prompt?.description,
          skills: skill && [{ name: skill.name, description: skill.description, instructions: skill.instructions }],
        }
      : undefined;

  return <AgentEditor key={JSON.stringify(params)} seed={seed} isAdmin={isAdmin} startAsPersona={params.persona === "1"} {...data} />;
}
