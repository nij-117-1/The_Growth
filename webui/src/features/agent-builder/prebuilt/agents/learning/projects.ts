import { z } from "zod";
import { clampProject } from "@/features/learning/projects/lib/clamp";
import { changeSavedProject, insertSavedProjects, listSavedProjects } from "@/features/learning/projects/lib/db";
import { titleKey } from "@/features/learning/projects/lib/title";
import { PROJECT_STATUSES, SavedProjectPatchSchema, SavedProjectSchema, type SavedProject } from "@/features/learning/projects/types";
import { readTool, writeTool } from "../../define";
import type { PrebuiltAgent, PrebuiltContext } from "../../types";
import { lines, now, readScope, short, subjectInfo, writeScope } from "./shared";

const LINK = "/learning/projects";

function tools({ username }: PrebuiltContext) {
  async function change(id: string, apply: (project: SavedProject, stamp: string) => SavedProject) {
    const stamp = now();
    const saved = await changeSavedProject(id, username, await writeScope(username), (p) => SavedProjectSchema.parse({ ...apply(p, stamp), updatedAt: stamp }));
    if (!saved) throw new Error("That project was not found.");
  }
  return {
    projects_list: readTool({
      id: "projects_list",
      description: "The learner's saved projects.",
      input: z.object({}),
      run: async () => {
        const scope = await readScope(username);
        const projects = await listSavedProjects(username, scope);
        return {
          ...subjectInfo(scope),
          total: projects.length,
          projects: projects.slice(0, 30).map((p) => ({ id: p.id, title: p.title, status: p.status, hours: p.estimated_hours ?? null, description: short(p.description, 150) })),
        };
      },
    }),
    projects_get: readTool({
      id: "projects_get",
      description: "One saved project with its details and recent comments.",
      input: z.object({ projectId: z.string().describe("Id from projects_list") }),
      run: async ({ projectId }) => {
        const project = (await listSavedProjects(username, await readScope(username))).find((p) => p.id === projectId);
        if (!project) throw new Error("Project not found.");
        const { owner: _owner, masterSubjectId: _subject, comments, ...rest } = project;
        return { ...rest, comments: comments.slice(-10).map((c) => ({ text: short(c.text, 500), createdAt: c.createdAt })) };
      },
    }),
    projects_save: writeTool({
      id: "projects_save",
      description: "Save new project ideas. A title already saved is skipped.",
      input: z.object({
        projects: z
          .array(
            z.object({
              title: z.string().min(1).max(200),
              description: z.string().max(2000),
              key_concepts: z.array(z.string()).optional(),
              estimated_hours: z.number().optional(),
              prerequisites: z.array(z.string()).optional(),
              deliverables: z.array(z.string()).optional(),
              stretch_goals: z.array(z.string()).optional(),
            }),
          )
          .min(1)
          .max(5),
      }),
      run: async ({ projects }) => {
        const scope = await writeScope(username);
        const seen = new Set((await listSavedProjects(username, scope)).map((p) => titleKey(p.title)));
        const stamp = now();
        const fresh: SavedProject[] = [];
        for (const raw of projects) {
          const project = clampProject({
            ...raw,
            key_concepts: lines(raw.key_concepts),
            prerequisites: lines(raw.prerequisites),
            deliverables: lines(raw.deliverables),
            stretch_goals: lines(raw.stretch_goals),
          });
          const key = titleKey(project.title);
          if (!key || seen.has(key)) continue;
          seen.add(key);
          fresh.push(
            SavedProjectSchema.parse({
              ...project,
              estimated_hours: project.estimated_hours ?? null,
              id: crypto.randomUUID(),
              owner: username,
              masterSubjectId: scope.activeId,
              createdAt: stamp,
              updatedAt: stamp,
            }),
          );
        }
        if (fresh.length > 0) await insertSavedProjects(fresh, username, scope);
        return { message: fresh.length ? `Saved ${fresh.length} project(s).` : "Those projects are already saved.", link: LINK };
      },
    }),
    projects_comment: writeTool({
      id: "projects_comment",
      description: "Add a progress note or comment to a project.",
      input: z.object({ projectId: z.string(), text: z.string().min(1).max(2000) }),
      run: async ({ projectId, text }) => {
        await change(projectId, (p, stamp) => ({ ...p, comments: [...p.comments, { id: crypto.randomUUID(), text: text.trim(), createdAt: stamp }] }));
        return { message: "Added the comment.", link: LINK };
      },
    }),
    projects_update: writeTool({
      id: "projects_update",
      description: "Change a project's status, title, description, hours or lists. Send only what changes; a list replaces the old one.",
      input: z.object({
        projectId: z.string(),
        status: z.enum(PROJECT_STATUSES).optional(),
        title: z.string().optional(),
        description: z.string().optional(),
        estimated_hours: z.number().int().optional(),
        key_concepts: z.array(z.string()).optional(),
        deliverables: z.array(z.string()).optional(),
        stretch_goals: z.array(z.string()).optional(),
      }),
      run: async ({ projectId, ...patch }) => {
        const edits = SavedProjectPatchSchema.parse(Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)));
        if (Object.keys(edits).length === 0) throw new Error("Nothing to change.");
        await change(projectId, (p, stamp) => ({
          ...p,
          ...edits,
          completedAt: edits.status !== undefined && edits.status !== p.status ? (edits.status === "done" ? stamp : null) : p.completedAt,
        }));
        return { message: "Updated the project.", link: LINK };
      },
    }),
  };
}

export const projectMentor: PrebuiltAgent = {
  id: "builtin-project-mentor",
  name: "Project Mentor",
  description: "Suggests practice projects, helps you plan them, and tracks progress.",
  category: "Learning",
  instructions: `You mentor practice projects. Check saved projects before suggesting, and do not repeat them.
- Ideas: fit their level and time; give goal, key concepts, deliverables, rough hours and a stretch goal.
- Blueprint (in chat): smallest useful version, main parts, build order in small steps, risks, how to know it works.
- When they report progress, offer to add a comment or update the status. Save only what they want; each change needs approval.`,
  starters: ["Suggest a weekend project for me", "Show my saved projects", "Plan the first steps of my current project", "Log progress on a project"],
  tools,
};
