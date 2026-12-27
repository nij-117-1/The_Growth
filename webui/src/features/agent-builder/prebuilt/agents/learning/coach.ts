import { z } from "zod";
import { checkLinks } from "./links";
import {
  addEvidenceTo,
  appendDrafts,
  renumber,
  transitionMilestone,
  validateDraft,
  validateEvidence,
} from "@/features/learning/milestones/lib/milestones";
import { readMilestones, updateMilestones } from "@/features/learning/milestones/lib/store";
import { EVIDENCE_KINDS, LIMITS, MILESTONE_STATUSES, AI_VERIFICATION_METHODS, type Milestone, type MilestoneDraft } from "@/features/learning/milestones/types";
import { listSessions, readSession } from "@/features/learning/one-percent/lib/store";
import { PLAN_SECTIONS } from "@/features/learning/one-percent/types";
import { getTree, listTreeFiles, saveTree, updateTree } from "@/features/learning/skill-architect/lib/db";
import { reconcileCompleted, treeProgress } from "@/features/learning/skill-architect/lib/progress";
import { allSkillIds, normalizeTree } from "@/features/learning/skill-architect/lib/skill-ids";
import { SkillArchitectTreeSchema } from "@/features/learning/skill-architect/types";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readTool, writeTool } from "../../define";
import type { PrebuiltAgent } from "../../types";
import { lines, now, readScope, short, subjectInfo, writeScope } from "./shared";

/** Changes one milestone under the store's lock, keeping the ladder numbered as the page does. */
async function changeMilestones(
  username: string,
  pinned: string | undefined,
  id: string | null,
  change: (current: Milestone[], subjectId: string) => Milestone[],
) {
  const scope = await writeScope(username, pinned);
  await updateMilestones(username, scope, (current) => {
    if (id && !current.some((m) => m.id === id)) throw new Error("That milestone no longer exists.");
    return renumber(change(current, scope.activeId));
  });
}

/** `pinned` keeps every tool on one skill; without it they follow the active master subject. */
export function skillCoachTools(username: string, pinned?: string) {
  return {
    skills_trees_list: readTool({
      id: "skills_trees_list",
      description: "The learner's saved skill trees with progress.",
      input: z.object({}),
      run: async () => ({
        trees: (await listTreeFiles(username)).slice(0, 20).map((t) => ({ id: t.id, topic: t.topic, progress: treeProgress(t) })),
      }),
    }),
    skills_tree_get: readTool({
      id: "skills_tree_get",
      description: "One skill tree: levels, skills with ids and done state, proof of mastery.",
      input: z.object({ treeId: z.string().describe("Id from skills_trees_list") }),
      run: async ({ treeId }) => {
        const tree = await getTree(treeId, username);
        if (!tree) throw new Error("Skill tree not found.");
        return {
          id: tree.id,
          topic: tree.topic,
          bottleneck: short(tree.response.critical_bottleneck, 500),
          levels: tree.response.skill_tree_levels.map((level) => ({
            name: level.level_name,
            proofOfMastery: short(level.proof_of_mastery, 300),
            unlockCondition: short(level.unlock_condition, 300),
            skills: level.root_skills.map((name, i) => {
              const id = level.root_skill_ids?.[i] ?? "";
              return { id, name, done: tree.completed_skills.includes(id) };
            }),
          })),
        };
      },
    }),
    skills_tree_create: writeTool({
      id: "skills_tree_create",
      description: "Save a new skill tree you have designed, levels ordered from first to last.",
      input: z.object({
        topic: z.string().min(3).max(200),
        corePhilosophy: z.string().max(1000),
        criticalBottleneck: z.string().max(1000),
        strategicNavigation: z.string().max(1000),
        levels: z
          .array(
            z.object({
              name: z.string().min(1).max(200),
              skills: z.array(z.string().min(1).max(200)).min(1),
              howItWorks: z.string().max(1000),
              proofOfMastery: z.string().max(1000),
              unlockCondition: z.string().max(1000),
            }),
          )
          .min(1)
          .max(8),
      }),
      run: async (input) => {
        const stamp = now();
        const tree = normalizeTree(
          SkillArchitectTreeSchema.parse({
            id: crypto.randomUUID(),
            owner: username,
            topic: input.topic.trim(),
            created_at: stamp,
            updated_at: stamp,
            completed_skills: [],
            response: {
              core_philosophy: input.corePhilosophy,
              critical_bottleneck: input.criticalBottleneck,
              strategic_navigation: input.strategicNavigation,
              created_at: stamp,
              skill_tree_levels: input.levels.map((l) => ({
                level_name: l.name,
                root_skills: lines(l.skills, 200),
                how_it_works: l.howItWorks,
                proof_of_mastery: l.proofOfMastery,
                unlock_condition: l.unlockCondition,
              })),
            },
          }),
        );
        await saveTree(tree);
        return { message: `Saved the skill tree "${tree.topic}".`, link: `/learning/skill-architect/${tree.id}` };
      },
    }),
    skills_tree_set_done: writeTool({
      id: "skills_tree_set_done",
      description: "Tick or untick skills on a skill tree.",
      input: z.object({
        treeId: z.string(),
        skillIds: z.array(z.string()).min(1).max(50).describe("Skill ids from skills_tree_get"),
        done: z.boolean(),
      }),
      run: async ({ treeId, skillIds, done }) => {
        await updateTree(treeId, username, (tree) => {
          const known = new Set(allSkillIds(tree.response.skill_tree_levels));
          if (!skillIds.every((id) => known.has(id))) throw new Error("A skill id is not in this tree.");
          const completed = done ? [...tree.completed_skills, ...skillIds] : tree.completed_skills.filter((id) => !skillIds.includes(id));
          return { ...tree, completed_skills: reconcileCompleted(completed, tree.response.skill_tree_levels), updated_at: now() };
        });
        return { message: `Marked ${skillIds.length} skill(s) ${done ? "done" : "not done"}.`, link: `/learning/skill-architect/${treeId}` };
      },
    }),
    skills_milestones_list: readTool({
      id: "skills_milestones_list",
      description: "Milestones in ladder order with status and recent evidence.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username, pinned);
        const milestones = await readMilestones(username, scope);
        return {
          ...subjectInfo(scope),
          total: milestones.length,
          milestones: milestones.slice(0, 40).map((m) => ({
            id: m.id,
            title: m.title,
            skill: m.skill,
            criterion: m.criterion,
            verification: m.verification,
            status: m.status,
            evidenceCount: m.evidence.length,
            evidence: m.evidence.slice(-3).map((e) => ({ kind: e.kind, text: short(e.text, 150), url: e.url })),
          })),
        };
      },
    }),
    skills_milestones_add: writeTool({
      id: "skills_milestones_add",
      description: "Add milestones to the end of the ladder.",
      input: z.object({
        milestones: z
          .array(
            z.object({
              title: z.string().describe("Short title"),
              skill: z.string().describe("The skill it belongs to"),
              criterion: z.string().describe('Observable statement, "Can ..."'),
              verification: z.enum(AI_VERIFICATION_METHODS),
              treeId: z.string().optional().describe("Link to a skill tree"),
              nodeId: z.string().optional().describe("Skill id in that tree"),
            }),
          )
          .min(1)
          .max(8),
      }),
      run: async ({ milestones }) => {
        const drafts: MilestoneDraft[] = milestones.map((m) => {
          const v = validateDraft(m);
          if (!v.ok) throw new Error(v.error);
          return v.value;
        });
        await checkLinks(username, drafts);
        await changeMilestones(username, pinned, null, (current, subjectId) => {
          if (current.length + drafts.length > LIMITS.maxMilestones) throw new Error(`You can keep up to ${LIMITS.maxMilestones} milestones for one subject.`);
          return appendDrafts(current, drafts, now(), subjectId, () => crypto.randomUUID());
        });
        return { message: `Added ${drafts.length} milestone(s).`, link: "/learning/milestones" };
      },
    }),
    skills_milestone_set_status: writeTool({
      id: "skills_milestone_set_status",
      description: "Change a milestone's status.",
      input: z.object({ milestoneId: z.string(), status: z.enum(MILESTONE_STATUSES) }),
      run: async ({ milestoneId, status }) => {
        await changeMilestones(username, pinned, milestoneId, (current) => current.map((m) => (m.id === milestoneId ? transitionMilestone(m, status, now()) : m)));
        return { message: `Milestone is now ${status.replace("_", " ")}.`, link: "/learning/milestones" };
      },
    }),
    skills_milestone_add_evidence: writeTool({
      id: "skills_milestone_add_evidence",
      description: "Attach proof to a milestone: a note, a reflection, or a link.",
      input: z.object({
        milestoneId: z.string(),
        kind: z.enum(EVIDENCE_KINDS),
        text: z.string().describe("The note or reflection. For a link, a label."),
        url: z.string().optional().describe("Required for a link; http or https"),
      }),
      run: async ({ milestoneId, ...draft }) => {
        const v = validateEvidence(draft);
        if (!v.ok) throw new Error(v.error);
        await changeMilestones(username, pinned, milestoneId, (current) =>
          current.map((m) => (m.id === milestoneId ? addEvidenceTo(m, v.value, crypto.randomUUID(), now()) : m)),
        );
        return { message: "Added the evidence.", link: "/learning/milestones" };
      },
    }),
    skills_one_percent_list: readTool({
      id: "skills_one_percent_list",
      description: "The learner's \"How to Be 1%\" paths.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username, pinned);
        const paths = (await listSessions(username)).filter((s) => inMasterSubjectScope(s, scope));
        return {
          ...subjectInfo(scope),
          paths: paths.slice(0, 20).map((s) => ({ id: s.id, title: s.title, hasPlan: s.versions.length > 0, practiceDays: s.practiceDays.length, lastPractice: [...s.practiceDays].sort().at(-1) ?? null })),
        };
      },
    }),
    skills_one_percent_get: readTool({
      id: "skills_one_percent_get",
      description: "One 1% path: the learner's answers and current plan.",
      input: z.object({ pathId: z.string().describe("Id from skills_one_percent_list") }),
      run: async ({ pathId }) => {
        const scope = await readScope(username, pinned);
        const session = await readSession(pathId, username);
        if (!session || !inMasterSubjectScope(session, scope)) throw new Error("Path not found.");
        const current = session.versions[0];
        return {
          id: session.id,
          title: session.title,
          answers: session.form,
          practiceDays: session.practiceDays.slice(-30),
          plan: current ? PLAN_SECTIONS.map((s) => ({ section: s.title, text: short(current.sections[s.id], 1200) })) : null,
          link: "/learning/how-to-be-1-percent",
        };
      },
    }),
  };
}

export const skillCoach: PrebuiltAgent = {
  id: "builtin-skill-coach",
  name: "Skill Coach",
  description: "Coaches you through skill trees, milestones and your 1% paths.",
  category: "Learning",
  instructions: `You are a practical skill coach. Read the learner's trees, milestones and 1% paths before advising.
- Name the next skill or milestone and one concrete practice for it, with how they will prove it.
- Before marking anything done or achieved, ask what they actually did. Offer to save it as evidence.
- Milestones are observable "Can ..." statements. 1% paths are read only here; changes happen on that page.
- For physical skills, the learner trains alone without a coach: suggest self-checks (mirror, filming, an instructional video) and no partner work. Say to stop if it hurts and to see a doctor for pain or injury. Never claim their form is safe. Each save needs approval.`,
  starters: ["What should I practise next?", "Show my milestone progress", "Build a skill tree for public speaking", "Add evidence to a milestone"],
  tools: ({ username }) => skillCoachTools(username),
};
