import type { PrebuiltAgent } from "../types";
import { skillCoach } from "./learning/coach";
import { explainer } from "./learning/explainer";
import { memoryCoach } from "./learning/memory";
import { studyPlanner } from "./learning/planner";
import { projectMentor } from "./learning/projects";
import { topicScout } from "./learning/scout";

export const LEARNING_AGENTS: PrebuiltAgent[] = [explainer, studyPlanner, skillCoach, memoryCoach, topicScout, projectMentor];
