/** Field-pack content for Today's Training: the words of each block and the tool that opens it. Pure data. */
import type { PackId } from "../../types";

export interface Tool {
  href: string;
  label: string;
}

export const TOOLS = {
  tutor: { href: "/learning/adaptive-tutor", label: "Tutor" },
  revision: { href: "/learning/memory-revision", label: "Memory revision" },
  mcq: { href: "/test-yourself/mcq", label: "Quiz questions" },
  log: { href: "/organise/practice-log", label: "Practice log and timer" },
  visual: { href: "/practice/visual-feedback", label: "Photo feedback" },
  interview: { href: "/practice/interview", label: "Interview practice" },
  projects: { href: "/learning/projects", label: "Projects" },
  explain: { href: "/chat/agents?agent=builtin-feynman", label: "Explain it back" },
  simulator: { href: "/practice/simulator", label: "Simulator" },
  scores: { href: "/test-yourself/scores", label: "Scoreboard" },
} satisfies Record<string, Tool>;

export type Phase = "learn" | "practise" | "check";

export interface Block {
  title: string;
  how: string;
}

export interface PhaseContent {
  name: string;
  warmUp: Block;
  main: Block;
  wrapUp: Block;
  tool: Tool;
}

const NOTE: Block = { title: "Write one line", how: "What got easier, and what is still hard?" };
const RECALL: Block = { title: "Warm up your memory", how: "Without looking, say or write what you already know about this." };

const study = (practise: Tool): Record<Phase, PhaseContent> => ({
  learn: {
    name: "Learn",
    warmUp: RECALL,
    main: { title: "Learn the key idea", how: "Study one small part. Ask for an example, then say it in your own words." },
    wrapUp: NOTE,
    tool: TOOLS.tutor,
  },
  practise: {
    name: "Practise",
    warmUp: RECALL,
    main: { title: "Use it", how: "Work through a realistic task. Mistakes are fine; note each one and try again." },
    wrapUp: NOTE,
    tool: practise,
  },
  check: {
    name: "Test yourself",
    warmUp: RECALL,
    main: { title: "Answer without help", how: "Answer questions from memory, then look up only what you missed." },
    wrapUp: NOTE,
    tool: TOOLS.mcq,
  },
});

export const PACK_SESSIONS: Record<PackId, Record<Phase, PhaseContent>> = {
  medicine: study(TOOLS.simulator),
  general: study(TOOLS.log),
  sport: {
    learn: {
      name: "Technique",
      warmUp: { title: "Warm up", how: "Easy movement first, building up gently." },
      main: { title: "Work on one point of technique", how: "Slow and controlled. Pick one cue and keep it for the whole block." },
      wrapUp: { title: "Cool down and note it", how: "Move easily, then write one line about how it felt." },
      tool: TOOLS.log,
    },
    practise: {
      name: "Practise",
      warmUp: { title: "Warm up", how: "Easy movement first, building up gently." },
      main: { title: "Train it", how: "Do your planned sets. Stop a set when your form breaks down." },
      wrapUp: { title: "Cool down and note it", how: "Move easily, then write one line about how it felt." },
      tool: TOOLS.log,
    },
    check: {
      name: "Measure",
      warmUp: { title: "Warm up", how: "Warm up fully before you measure anything." },
      main: { title: "Test one thing", how: "Do one honest try the same way as last time and write the result down." },
      wrapUp: { title: "Cool down and save the result", how: "Add the number to your scoreboard." },
      tool: TOOLS.scores,
    },
  },
};

/** A rest day still counts: something quiet that needs no physical or mental strain. */
export const REST_SESSIONS: Record<PackId, PhaseContent> = {
  medicine: {
    name: "Gentle review",
    warmUp: { title: "Settle", how: "Sit comfortably, have some water." },
    main: { title: "Look over old material", how: "Only things you have seen before. No new topics, no tests." },
    wrapUp: { title: "Stop and rest", how: "Finish on time. Sleep helps you remember." },
    tool: TOOLS.revision,
  },
  general: {
    name: "Gentle review",
    warmUp: { title: "Settle", how: "Sit comfortably, have some water." },
    main: { title: "Look over old material", how: "Only things you have seen before. Nothing new or hard." },
    wrapUp: { title: "Stop and rest", how: "Finish on time. Rest is part of getting better." },
    tool: TOOLS.revision,
  },
  sport: {
    name: "Rest day",
    warmUp: { title: "No training", how: "No running, lifting or drills today." },
    main: { title: "Study, sitting down", how: "Read or watch how the technique is done, and picture yourself doing it." },
    wrapUp: { title: "Look after yourself", how: "Eat, drink and sleep well. See a doctor about pain." },
    tool: TOOLS.tutor,
  },
};

/** Checkpoint words that point to a better practice tool than the pack's default. First match wins. */
export const TOPIC_TOOLS: { words: RegExp; tool: Tool }[] = [
  { words: /\b(interviews?|viva|oral exam|audition)\b/i, tool: TOOLS.interview },
  { words: /\b(explain|teach|present|presentation|speech)\b/i, tool: TOOLS.explain },
  { words: /\b(technique|posture|draw|drawing|sutur\w*|knots?|plating|knife|handwriting)\b/i, tool: TOOLS.visual },
  { words: /\b(build|project|portfolio|prototype)\b/i, tool: TOOLS.projects },
];
