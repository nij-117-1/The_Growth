import type { PrebuiltAgent } from "../types";
import { EXPLAIN_AGENTS } from "./learning/explain";
import { skillCoach } from "./learning/coach";
import { memoryCoach } from "./learning/memory";
import { studyPlanner } from "./learning/planner";
import { projectMentor } from "./learning/projects";
import { topicScout } from "./learning/scout";
import { tutor } from "./learning/tutor";

export const LEARNING_AGENTS: PrebuiltAgent[] = [tutor, ...EXPLAIN_AGENTS, studyPlanner, skillCoach, memoryCoach, topicScout, projectMentor];
