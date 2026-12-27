/**
 * Ready-made sets of apps and agents for a new skill board. Client-safe and pure.
 * Edit the list here: apps are page addresses, agents are prebuilt agent ids.
 * The skill's own coach is offered with every pack.
 */
import type { MasterSubjectKind } from "@/features/master-subject/types";

export interface StarterPack {
  id: string;
  name: string;
  description: string;
  apps: readonly string[];
  agents: readonly string[];
  /** Words in a skill's name that suggest this pack. */
  words?: RegExp;
}

export const STARTER_PACKS: readonly StarterPack[] = [
  {
    id: "language",
    name: "Language",
    description: "Daily lessons, words, speaking practice and quizzes.",
    apps: ["/linguistic/today", "/linguistic/words", "/linguistic/everyday", "/linguistic/roleplay", "/linguistic/language-tester"],
    agents: ["builtin-language-tutor", "builtin-language-helper", "builtin-story-time"],
    words: /\b(language|english|spanish|french|german|italian|portuguese|japanese|chinese|mandarin|korean|hindi|arabic|russian|dutch|thai|tamil|bengali|urdu|sanskrit)\b(?!\s+box)/i,
  },
  {
    id: "coding",
    name: "Coding and tech",
    description: "A study plan, a tutor, projects to build and checks on what you know.",
    apps: ["/learning/roadmap", "/learning/adaptive-tutor", "/work/projects", "/test-yourself/mcq", "/remember/memory-revision"],
    agents: ["builtin-explainer", "builtin-quiz-master", "builtin-researcher"],
    words: /\b(python|java|javascript|typescript|rust|golang|sql|coding|programming|software|react|devops|cloud|kubernetes|data|machine learning|ai)\b|c\+\+/i,
  },
  {
    id: "knowledge",
    name: "Study and knowledge",
    description: "Plan what to study, understand it and remember it.",
    apps: ["/learning/roadmap", "/learning/key-points", "/learning/knowledge-map", "/remember/memory-revision", "/test-yourself/mcq"],
    agents: ["builtin-explainer", "builtin-quiz-master", "builtin-reading-companion"],
  },
  {
    id: "physical",
    name: "Physical and sport",
    description: "Timers, body basics, sleep, food and keeping the habit.",
    apps: ["/wellbeing/body", "/wellbeing/body/timer", "/wellbeing/body/sleep", "/wellbeing/food-diary", "/organise/practice-log"],
    agents: ["builtin-habit-coach", "builtin-mindset-coach"],
    words: /\b(gym|fitness|running|boxing|yoga|swimming|cycling|football|cricket|tennis|badminton|martial|karate|strength|dance)\b/i,
  },
  {
    id: "creative",
    name: "Creative",
    description: "Exercises for ideas, craft studios and feedback on your work.",
    apps: ["/gym/create", "/gym/create/idea-gym", "/gym/studio", "/practice/daily-task", "/practice/visual-feedback"],
    agents: ["builtin-writer", "builtin-mindset-coach"],
    words: /\b(drawing|painting|sketching|music|guitar|piano|singing|writing|design|photography|art|poetry)\b/i,
  },
  {
    id: "communication",
    name: "Communication",
    description: "Speaking clearly, confidence, debate and hard conversations.",
    apps: ["/communicate/clarity-trainer", "/communicate/extempore", "/communicate/confidence-builder", "/communicate/debate", "/communicate/hard-talk"],
    agents: ["builtin-sparring-partner", "builtin-writing-assistant"],
    words: /\b(communication|speaking|public speaking|negotiation|debate|leadership|presentation)\b/i,
  },
  {
    id: "career",
    name: "Career and interviews",
    description: "Your CV, interview practice and the next step in your work.",
    apps: ["/work/career", "/work/career/cv", "/work/career/choose", "/work/interview", "/work/projects"],
    agents: ["builtin-interview-coach", "builtin-writing-assistant"],
    words: /\b(career|interview|job|resume|cv|placement)\b/i,
  },
  {
    id: "general",
    name: "General",
    description: "A small mix that suits most skills.",
    apps: ["/learning/roadmap", "/organise/practice-log", "/organise/review"],
    agents: ["builtin-explainer", "builtin-habit-coach"],
  },
];

/** The pack to show first: by the skill's name, else by its kind. The person can pick another. */
export function suggestPack({ name, kind }: { name: string; kind: MasterSubjectKind }): StarterPack {
  const byId = (id: string) => STARTER_PACKS.find((pack) => pack.id === id)!;
  // A name such as "Thai boxing" is a sport, so the kind the person chose comes first for those.
  if (kind === "physical") return byId("physical");
  const named = STARTER_PACKS.find((pack) => pack.words?.test(name));
  return named ?? byId(kind === "creative" ? "creative" : kind === "mixed" ? "general" : "knowledge");
}
