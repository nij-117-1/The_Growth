// src/app/(authenticated)/agent-builder/setup/new/page.tsx
/**
 * Build a new agent. It can start from a template (?template=), a saved prompt
 * (?prompt=) or a saved skill (?skill=).
 */
import { AgentEditor, type AgentSeed } from "@/features/agent-builder/components/editor/agent-editor";
import { loadEditorData } from "@/features/agent-builder/lib/editor-data";
import { INSTRUCTION_TEMPLATES } from "@/features/agent-builder/lib/instruction-templates";
import { requireAdminPage } from "@/features/identity/lib/auth-guard";

export const dynamic = "force-dynamic";

export default async function NewAgentPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; prompt?: string; skill?: string }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const data = await loadEditorData();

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

  return <AgentEditor key={JSON.stringify(params)} seed={seed} {...data} />;
}
