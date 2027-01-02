/**
 * The app catalogue: which category each app sits in, and where. The order here is the order
 * people see. The catalogue, the Add apps window and search all read this file, so to move or
 * rename an app, edit it here only. When an address moves, add a permanent redirect from the old
 * one in next.config.ts, so saved boards and links keep working. Client-safe.
 */

export const APP_GROUPS = ["Start here", "Learn", "Practise", "Check", "Tools"] as const;
export type AppGroup = (typeof APP_GROUPS)[number];

/** An address, or an address with the name the catalogue and search should use. */
type Item = string | readonly [href: string, title: string];

interface Category {
  title: string;
  /** One line shown on the category card. */
  about: string;
  apps: Partial<Record<AppGroup, readonly Item[]>>;
}

export const APP_CATEGORIES: readonly Category[] = [
  {
    title: "Think",
    about: "Logic, patterns, focus and judgement",
    apps: {
      "Start here": [["/think", "Think Drills"], ["/think/logic", "Logic Games"], "/think/bias"],
      Learn: [["/think/maths", "Maths"]],
      Practise: [
        "/think/session", ["/think/codes", "Codes"], "/think/observation-trainer",
        ["/think/simulator", "Scenarios"], "/think/focus-session", ["/think/detective", "Detective"],
      ],
    },
  },
  {
    title: "Communicate",
    about: "Speak, persuade and handle hard talks",
    apps: {
      "Start here": [["/communicate/extempore", "Speaking"], ["/communicate/everyday-talk", "Conversations"]],
      Practise: [
        "/communicate/confidence-builder", "/communicate/debate", "/communicate/negotiation", "/communicate/chat-rooms",
      ],
    },
  },
  {
    title: "Language",
    about: "Learn a language by using it",
    apps: {
      "Start here": [["/linguistic/today", "Daily Lesson"], "/linguistic/words", ["/linguistic/everyday", "Phrases"]],
      Learn: ["/linguistic/sounds", "/linguistic/snap"],
      Practise: ["/linguistic/roleplay"],
      Check: [["/linguistic/language-tester", "Language Quiz"]],
    },
  },
  {
    title: "Create",
    about: "Ideas, stories, art and music",
    apps: {
      "Start here": [["/create", "Creative Exercises"], ["/create/studio", "Craft Studios"]],
      Practise: ["/create/story-sayer", "/create/daily-task"],
      Check: ["/create/visual-feedback"],
    },
  },
  {
    title: "Learn",
    about: "Plan and understand a subject",
    apps: {
      "Start here": [["/learn/roadmap", "Study Plan"], ["/learn/adaptive-tutor", "Learn a topic"]],
      Learn: [
        ["/learn/topic-suggestions", "What to learn next"], ["/learn/resource-suggestor", "Sources"],
        ["/learn/knowledge-map", "Maps and Skills"], ["/learn/reader", "Margin Reader"],
      ],
      Tools: ["/learn/milestones"],
    },
  },
  {
    title: "Remember",
    about: "Make what you learn stay",
    apps: {
      "Start here": [["/remember/memory-revision", "Review"], ["/remember/memory", "Memory Drills"]],
    },
  },
  {
    title: "Test yourself",
    about: "Check what you really know",
    apps: {
      "Start here": ["/test-yourself/mcq", "/test-yourself/grader", "/test-yourself/mastery"],
      Practise: ["/test-yourself/theoretical", "/test-yourself/challenges"],
      Check: ["/test-yourself/scores"],
      Tools: [["/test-yourself/expert-answer", "Answers"]],
    },
  },
  {
    title: "Wellbeing",
    about: "Movement and martial arts",
    apps: {
      Practise: ["/wellbeing/martial-arts"],
    },
  },
  {
    title: "Work and money",
    about: "Jobs, interviews and projects",
    apps: {
      "Start here": [["/work/career", "Career"], ["/work/projects", "Projects"]],
      Practise: ["/work/interview"],
    },
  },
  {
    title: "Organise",
    about: "Practice records for a skill",
    apps: {
      Tools: ["/organise/practice-log"],
    },
  },
  {
    title: "Personal",
    about: "Your feelings, body, food, tasks, notes and money",
    apps: {
      "Start here": [
        ["/personal/feel", "Feel"], ["/personal/body", "Body"], ["/personal/food-diary", "Food"],
        ["/personal/money-first-step", "Money"], ["/tasks", "Tasks"],
      ],
      Practise: [
        ["/path/map", "My Path"], "/personal/notes", "/personal/decisions",
        ["/personal/checklists", "Checklists"],
      ],
      Check: [["/personal/log", "My Activity"], "/personal/brain-check-in"],
      Tools: ["/personal/motivation"],
    },
  },
  {
    title: "General",
    about: "Search, diagrams, files and speech",
    apps: {
      "Start here": ["/general/web-search", ["/general/diagram", "Diagrams and Charts"], ["/general/markdown-viewer", "Markdown"]],
      Tools: [
        ["/general/live-transcription", "Speech"], "/general/ai-detector", ["/general/rss/viewer", "RSS Reader"],
      ],
    },
  },
];

/**
 * Addresses that moved, old to new, copied from the permanent redirects in next.config.ts. The page
 * list an admin stores keeps the old address of a page seeded before a move, so the catalogue hides
 * that row whenever its new address is already listed. `catalog.test.ts` checks this list against
 * next.config.ts, so the two cannot drift. Each new address is the final one, not a stop on the way.
 */
export const MOVED_ADDRESSES: ReadonlyArray<readonly [from: string, to: string]> = [
  ["/tools/web-search", "/general/web-search"],
  ["/tools/diagram", "/general/diagram"],
  ["/tools/vision", "/general/vision"],
  ["/tools/charts", "/general/charts"],
  ["/tools/markdown-viewer", "/general/markdown-viewer"],
  ["/tools/live-transcription", "/general/live-transcription"],
  ["/tools/text-to-speech", "/general/text-to-speech"],
  ["/tools/ai-detector", "/general/ai-detector"],
  ["/tools/rss", "/general/rss"],
  ["/utilities/web-search", "/general/web-search"],
  ["/utilities/diagram", "/general/diagram"],
  ["/utilities/vision", "/general/vision"],
  ["/utilities/charts", "/general/charts"],
  ["/utilities/markdown-viewer", "/general/markdown-viewer"],
  ["/utilities/live-transcription", "/general/live-transcription"],
  ["/utilities/text-to-speech", "/general/text-to-speech"],
  ["/utilities/ai-detector", "/general/ai-detector"],
  ["/utilities/rss", "/general/rss"],
  ["/practice/clarity-trainer", "/communicate/clarity-trainer"],
  ["/practice/extempore", "/communicate/extempore"],
  ["/people/hard-talk", "/communicate/hard-talk"],
  ["/practice/confidence-builder", "/communicate/confidence-builder"],
  ["/practice/debate", "/communicate/debate"],
  ["/practice/negotiation", "/communicate/negotiation"],
  ["/practice/executive-eq", "/communicate/executive-eq"],
  ["/practice/joke-coach", "/communicate/joke-coach"],
  ["/practice/flattery-trainer", "/communicate/flattery-trainer"],
  ["/gym/feel/talk", "/communicate/everyday-talk"],
  ["/path/situations", "/communicate/real-situations"],
  ["/chat/rooms", "/communicate/chat-rooms"],
  ["/practice/mcq", "/test-yourself/mcq"],
  ["/practice/grader", "/test-yourself/grader"],
  ["/practice/theoretical", "/test-yourself/theoretical"],
  ["/practice/expert-answer", "/test-yourself/expert-answer"],
  ["/practice/solve-mcq", "/test-yourself/solve-mcq"],
  ["/path/mastery", "/test-yourself/mastery"],
  ["/path/scores", "/test-yourself/scores"],
  ["/gym/check", "/personal/brain-check-in"],
  ["/test-yourself/brain-check-in", "/personal/brain-check-in"],
  ["/learning/challenges", "/test-yourself/challenges"],
  ["/notes", "/personal/notes"],
  ["/organise/notes", "/personal/notes"],
  ["/growth/review", "/personal/review"],
  ["/organise/review", "/personal/review"],
  ["/growth/log", "/personal/log"],
  ["/organise/log", "/personal/log"],
  ["/tools/trip-checklist", "/personal/checklists"],
  ["/organise/trip-checklist", "/personal/checklists"],
  ["/personal/trip-checklist", "/personal/checklists"],
  ["/people/promises", "/tasks/promises"],
  ["/organise/promises", "/tasks/promises"],
  ["/personal/promises", "/tasks/promises"],
  ["/practice/practice-log", "/organise/practice-log"],
  ["/gym/feel", "/personal/feel"],
  ["/wellbeing/feel", "/personal/feel"],
  ["/body", "/personal/body"],
  ["/wellbeing/body", "/personal/body"],
  ["/learning/motivation", "/personal/motivation"],
  ["/wellbeing/motivation", "/personal/motivation"],
  ["/tools/food-diary", "/personal/food-diary"],
  ["/wellbeing/food-diary", "/personal/food-diary"],
  ["/tools/nutrition", "/personal/nutrition"],
  ["/wellbeing/nutrition", "/personal/nutrition"],
  ["/tools/ingredients", "/personal/ingredients"],
  ["/wellbeing/ingredients", "/personal/ingredients"],
  ["/tools/recipe-finder", "/personal/recipe-finder"],
  ["/wellbeing/recipe-finder", "/personal/recipe-finder"],
  ["/money/budget", "/personal/budget"],
  ["/money/calculators", "/personal/calculators"],
  ["/money", "/personal/money-first-step"],
  ["/think/decisions", "/personal/decisions"],
  ["/practice/martial-arts", "/wellbeing/martial-arts"],
  ["/learning/next-topic-suggestor", "/learn/topic-suggestions"],
  ["/learning/roadmap", "/learn/roadmap"],
  ["/learning/adaptive-tutor", "/learn/adaptive-tutor"],
  ["/learning/key-points", "/learn/key-points"],
  ["/learning/course-builder", "/learn/course-builder"],
  ["/learning/knowledge-map", "/learn/knowledge-map"],
  ["/learning/how-to-be-1-percent", "/learn/how-to-be-1-percent"],
  ["/learning/topic-of-the-day", "/learn/topic-of-the-day"],
  ["/learning/resource-suggestor", "/learn/resource-suggestor"],
  ["/learning/trends", "/learn/trends"],
  ["/learning/arxiv", "/learn/arxiv"],
  ["/learning/topic-suggestions", "/learn/topic-suggestions"],
  ["/learning/pareto-topics", "/learn/pareto-topics"],
  ["/learning/tasks", "/learn/tasks"],
  ["/learning/milestones", "/learn/milestones"],
  ["/reader", "/learn/reader"],
  ["/gym/create", "/create"],
  ["/gym/studio", "/create/studio"],
  ["/learning/story-sayer", "/create/story-sayer"],
  ["/practice/daily-task", "/create/daily-task"],
  ["/practice/visual-feedback", "/create/visual-feedback"],
  ["/gym/memory", "/remember/memory"],
  ["/learning/memory-revision", "/remember/memory-revision"],
  ["/learning/memory-helper", "/remember/memory-helper"],
  ["/learning/memory-questions", "/remember/memory-questions"],
  ["/learning/memory-quiz", "/remember/memory-quiz"],
  ["/career", "/work/career"],
  ["/practice/interview", "/work/interview"],
  ["/learning/projects", "/work/projects"],
  ["/gym/think", "/think"],
  ["/gym/session", "/think/session"],
  ["/practice/puzzle", "/think/puzzle"],
  ["/practice/riddle", "/think/riddle"],
  ["/practice/observation-trainer", "/think/observation-trainer"],
  ["/practice/foresight-trainer", "/think/foresight-trainer"],
  ["/practice/battleground", "/think/battleground"],
  ["/practice/simulator", "/think/simulator"],
  ["/practice/guess-game", "/think/guess-game"],
];

/** Where pages an admin added, and anything not listed above, appear. */
export const OTHER_CATEGORY = "Other";

/**
 * Categories for the Dashboard only. The By skill board and its app manager leave them out, because
 * these apps are not tied to one skill. Logic Games is its own app: it picks its skill or subskill in its
 * own session bar, not from a skill board. They stay in the catalogue, search and the Dashboard.
 */
export const GENERAL_CATEGORIES: ReadonlySet<string> = new Set(["Personal", "General", "Logic Games", "Detective", "Scenarios"]);

/**
 * Tabs and set-up screens of another app. The catalogue offers only the parent; search still
 * finds both. A board that saved one of these shows the parent.
 */
export const FOLDED_APPS: Record<string, string> = {
  // Logic Games: its modes keep their addresses, and boards that saved them show the one app.
  "/think/puzzle": "/think/logic",
  "/think/riddle": "/think/logic",
  "/think/guess-game": "/think/logic",
  // Detective: Case File and Cross-Examine keep their addresses under one start page.
  "/think/deduction": "/think/detective",
  "/think/cross-examine": "/think/detective",
  // Communicate: Conversations and Speaking keep each mode's address under one app.
  "/communicate/real-situations": "/communicate/everyday-talk",
  "/communicate/executive-eq": "/communicate/everyday-talk",
  "/communicate/flattery-trainer": "/communicate/everyday-talk",
  "/communicate/hard-talk": "/communicate/everyday-talk",
  "/communicate/clarity-trainer": "/communicate/extempore",
  "/communicate/joke-coach": "/communicate/extempore",
  // Personal, Work and Wellbeing: each mode keeps its address under its app.
  "/personal/feel/stress": "/personal/feel",
  "/personal/feel/pause": "/personal/feel",
  "/personal/feel/wait": "/personal/feel",
  "/personal/feel/bounce-back": "/personal/feel",
  "/personal/feel/check-in": "/personal/feel",
  "/personal/feel/patterns": "/personal/feel",
  "/personal/body/sleep": "/personal/body",
  "/personal/body/timer": "/personal/body",
  "/path/recovery": "/personal/body",
  "/personal/nutrition": "/personal/food-diary",
  "/personal/ingredients": "/personal/food-diary",
  "/personal/recipe-finder": "/personal/food-diary",
  "/money/practice": "/personal/money-first-step",
  "/personal/calculators": "/personal/money-first-step",
  "/personal/budget": "/personal/money-first-step",
  "/tasks/daily-schedule": "/tasks",
  "/tasks/reminders": "/tasks",
  "/tasks/counters": "/tasks",
  "/tasks/promise-land": "/tasks/promises",
  "/path/coach": "/path/map",
  "/personal/review": "/personal/log",
  "/work/career/cv": "/work/career",
  "/work/career/choose": "/work/career",
  "/path/known": "/work/projects",
  // General: Charts, From an image and Text to speech keep their addresses under one app each.
  "/general/charts": "/general/diagram",
  "/general/vision": "/general/markdown-viewer",
  "/general/text-to-speech": "/general/live-transcription",
  // Create: Craft Studios' studios, and Idea Gym and Idea Mixer, keep their addresses under one app each.
  "/create/idea-gym": "/create",
  "/create/mixer": "/create",
  "/create/studio/figure-timer": "/create/studio",
  "/create/studio/colour-trainer": "/create/studio",
  "/create/studio/ear-trainer": "/create/studio",
  "/create/studio/rhythm-trainer": "/create/studio",
  "/create/studio/metronome": "/create/studio",
  "/create/studio/chord-player": "/create/studio",
  "/create/studio/recorder": "/create/studio",
  // Learn
  "/learn/key-points": "/learn/adaptive-tutor",
  "/learn/course-builder": "/learn/adaptive-tutor",
  "/learn/how-to-be-1-percent": "/learn/roadmap",
  "/learn/tasks": "/learn/roadmap",
  "/learn/pareto-topics": "/learn/topic-suggestions",
  "/learn/topic-of-the-day": "/learn/topic-suggestions",
  "/learn/trends": "/learn/resource-suggestor",
  "/learn/arxiv": "/learn/resource-suggestor",
  // Remember
  "/remember/memory/palace": "/remember/memory",
  "/remember/memory-quiz": "/remember/memory-revision",
  "/remember/memory-questions": "/remember/memory-revision",
  "/remember/memory-helper": "/remember/memory-revision",
  // Test yourself: Answers
  "/test-yourself/solve-mcq": "/test-yourself/expert-answer",
  // Language: Daily Lesson, Phrases, Listening and Language Quiz keep each mode's address under one app.
  "/linguistic/word-of-the-day": "/linguistic/today",
  "/linguistic/sentence-of-the-day": "/linguistic/today",
  "/linguistic/patterns": "/linguistic/everyday",
  "/linguistic/numbers": "/linguistic/sounds",
  "/linguistic/overheard": "/linguistic/sounds",
  "/linguistic/language-tester/fib": "/linguistic/language-tester",
  "/linguistic/language-tester/challenge": "/linguistic/language-tester",
  // Maths Coach, and the other Codes and Scenarios modes, keep their addresses under the app.
  "/think/coach": "/think/maths",
  "/think/codes/signals": "/think/codes",
  "/think/codes/stego": "/think/codes",
  "/think/foresight-trainer": "/think/simulator",
  "/think/battleground": "/think/simulator",
  "/learn/knowledge-map?tool=skills": "/learn/knowledge-map",
  "/learn/tasks?tool=guide": "/learn/tasks",
  "/learn/roadmap?tool=daily-plan": "/learn/roadmap",
  "/learn/roadmap?tool=now": "/learn/roadmap",
  "/learning/projects?tool=blueprint": "/work/projects",
  "/learning/projects?tool=ideas": "/work/projects",
  "/work/projects?tool=blueprint": "/work/projects",
  "/work/projects?tool=ideas": "/work/projects",
  "/learn/adaptive-tutor?tool=prompts": "/learn/adaptive-tutor",
  "/learn/topic-suggestions?tool=subtopics": "/learn/topic-suggestions",
  "/remember/memory-revision/sets": "/remember/memory-revision",
  "/linguistic/roleplay/roles": "/linguistic/roleplay",
  "/general/rss/manager": "/general/rss/viewer",
  "/personal/motivation/quote": "/personal/motivation",
  "/personal/motivation/reflect": "/personal/motivation",
  "/learning/knowledge-map?tool=skills": "/learn/knowledge-map",
  "/learning/tasks?tool=guide": "/learn/tasks",
  "/learning/roadmap?tool=daily-plan": "/learn/roadmap",
  "/learning/roadmap?tool=now": "/learn/roadmap",
  "/learning/adaptive-tutor?tool=prompts": "/learn/adaptive-tutor",
  "/learning/topic-suggestions?tool=subtopics": "/learn/topic-suggestions",
  "/learning/memory-revision/sets": "/remember/memory-revision",
  "/tools/rss/manager": "/general/rss/viewer",
  "/utilities/rss/manager": "/general/rss/viewer",
  "/learning/motivation/quote": "/personal/motivation",
  "/learning/motivation/reflect": "/personal/motivation",
  "/wellbeing/motivation/quote": "/personal/motivation",
  "/wellbeing/motivation/reflect": "/personal/motivation",
};

/** Overviews, history and set-up: not offered as apps. A board that already saved one keeps it. */
export const HIDDEN_APPS: ReadonlySet<string> = new Set([
  "/gym", "/gym/work", "/gym/progress", "/growth", "/path", "/start", "/learn/sessions", "/utilities",
]);

export interface AppPlace {
  category: string;
  group: AppGroup;
  /** Set only when the catalogue renames the app. */
  title?: string;
  /** Sort order across the whole catalogue. */
  position: number;
}

export const APP_PLACES: ReadonlyMap<string, AppPlace> = new Map(
  APP_CATEGORIES.flatMap((category) =>
    APP_GROUPS.flatMap((group) =>
      (category.apps[group] ?? []).map((item) => {
        const [href, title] = typeof item === "string" ? [item, undefined] : item;
        return [href, { category: category.title, group, title }] as const;
      }),
    ),
  ).map(([href, place], position) => [href, { ...place, position }] as const),
);
