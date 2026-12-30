// src/app/(authenticated)/agent-builder/by-skill/page.tsx
/** Which agents are on in each skill, with the skill's shared subject.md. */
import Link from "next/link";
import { Layers } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { loadSharedFile } from "@/features/agent-builder/actions/memory-actions";
import { AgentsBySkill, type SkillAgent } from "@/features/agent-builder/components/agents-by-skill";
import { PHONE_PAGE } from "@/features/agent-builder/components/phone-page";
import { coachId } from "@/features/agent-builder/lib/coach-id";
import { userAgentDefinitions } from "@/features/agent-builder/lib/definitions";
import { subjectFileKey } from "@/features/agent-builder/lib/memory-text";
import { enabledPrebuiltIds } from "@/features/agent-builder/lib/prebuilt-store";
import { isAgentInSkill } from "@/features/agent-builder/lib/skill-scope";
import { readSkillRules } from "@/features/agent-builder/lib/skill-scope-store";
import { ALWAYS_ON_IDS } from "@/features/agent-builder/prebuilt/types";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState } from "@/features/common/components/states";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { listAllAgents } from "@/features/skill-workspace/lib/agents";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AgentsBySkillPage({ searchParams }: { searchParams: Promise<{ skill?: string }> }) {
  const { username } = await validateIdentity();
  const [{ subjects, activeId }, { skill }] = await Promise.all([getMasterSubjectsForUser(username), searchParams]);
  const current = subjects.find((s) => s.id === skill) ?? subjects.find((s) => s.id === activeId) ?? subjects[0];

  let content = (
    <EmptyState
      icon={Layers}
      title="No skills yet"
      action={
        <Link href="/skills" className={cn(buttonVariants({ variant: "default" }), "h-11 md:h-8")}>
          Add your first skill
        </Link>
      }
    >
      A skill is the field you are learning, such as Spanish. Each skill gets its own set of agents and notes. For example, Spanish A2 could have Language Tutor and Quiz Master on, and Quiz Master off in Piano.
    </EmptyState>
  );
  if (current) {
    const [all, { off, only }, definitions, enabled, notes] = await Promise.all([
      listAllAgents(username),
      readSkillRules(username),
      userAgentDefinitions(username),
      enabledPrebuiltIds(username),
      loadSharedFile(subjectFileKey(current.id)),
    ]);
    const coach = definitions.find((agent) => agent.id === coachId(current.id) && enabled.has(agent.id));
    const agents: SkillAgent[] = [
      ...(coach ? [{ id: coach.id, name: coach.name, description: coach.description, source: "Coach", on: true, selected: false, locked: "The coach belongs to this skill." }] : []),
      ...all.map((agent) => ({
        ...agent,
        on: isAgentInSkill(agent.id, current.id, off, only),
        selected: Boolean(only[agent.id]),
        locked: ALWAYS_ON_IDS.includes(agent.id) && isAgentInSkill(agent.id, current.id, off, only) ? "Always on." : undefined,
      })),
    ];
    content = (
      <>
        <nav aria-label="Skills" className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/agent-builder/by-skill?skill=${encodeURIComponent(s.id)}`}
              aria-current={s.id === current.id ? "page" : undefined}
              className={cn(buttonVariants({ variant: s.id === current.id ? "default" : "outline" }), "h-11 max-w-full md:h-8")}
            >
              <span className="truncate">{s.name}</span>
            </Link>
          ))}
        </nav>
        <section aria-labelledby="skill-notes" className="space-y-2 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="skill-notes" className="text-base font-semibold">subject.md</h2>
            <Link href={`/agent-builder/subject?skill=${encodeURIComponent(current.id)}`} className={cn(buttonVariants({ variant: "outline" }), "h-11 md:h-8")}>
              Edit notes
            </Link>
          </div>
          {notes.trim() ? (
            <p tabIndex={0} className="max-h-40 overflow-y-auto whitespace-pre-wrap font-mono text-xs wrap-anywhere">{notes.trim()}</p>
          ) : (
            <p className="text-sm text-muted-foreground">Empty. What you write here is shared by the agents working in {current.name}.</p>
          )}
        </section>
        <AgentsBySkill key={current.id} skillId={current.id} agents={agents} />
        <p className="text-sm text-muted-foreground">
          Prebuilt agents you switched off entirely are not listed. Turn them on under <Link href="/agent-builder/prebuilt" className="underline underline-offset-4">Prebuilt agents</Link>.
        </p>
      </>
    );
  }

  return (
    <div className={PHONE_PAGE}>
      <PageHeader icon={Layers} title="Agents by skill" description="See and change which agents are on in each skill." />
      {content}
    </div>
  );
}
