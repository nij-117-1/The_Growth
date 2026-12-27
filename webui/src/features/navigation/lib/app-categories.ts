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
      "Start here": [["/think", "Think Drills"], "/think/puzzle", "/think/bias"],
      Learn: ["/think/maths"],
      Practise: [
        "/think/session", "/think/riddle", "/think/codes", "/think/codes/signals", "/think/observation-trainer",
        "/think/foresight-trainer", "/think/battleground", "/think/simulator", "/think/guess-game", "/think/focus-session",
      ],
      Tools: ["/think/decisions"],
    },
  },
  {
    title: "Communicate",
    about: "Speak, persuade and handle hard talks",
    apps: {
      "Start here": ["/communicate/clarity-trainer", "/communicate/extempore", "/communicate/hard-talk"],
      Practise: [
        "/communicate/confidence-builder", "/communicate/debate", "/communicate/negotiation", "/communicate/executive-eq", "/communicate/joke-coach",
        "/communicate/flattery-trainer",
        "/communicate/everyday-talk", "/communicate/real-situations", "/communicate/chat-rooms",
      ],
    },
  },
  {
    title: "Language",
    about: "Learn a language by using it",
    apps: {
      "Start here": [["/linguistic/today", "Daily Language Lesson"], "/linguistic/words", ["/linguistic/everyday", "Everyday Phrases"]],
      Learn: [
        "/linguistic/sounds", ["/linguistic/patterns", "Sentence Patterns"], "/linguistic/word-of-the-day",
        "/linguistic/sentence-of-the-day", "/linguistic/snap",
      ],
      Practise: [["/linguistic/numbers", "Numbers by Ear"], "/linguistic/overheard", ["/linguistic/roleplay", "Language Roleplay"]],
      Check: [
        ["/linguistic/language-tester", "Language Quiz"], "/linguistic/language-tester/fib",
        ["/linguistic/language-tester/challenge", "Translation Challenge"],
      ],
    },
  },
  {
    title: "Create",
    about: "Ideas, stories, art and music",
    apps: {
      "Start here": [["/create", "Creative Exercises"], "/create/idea-gym", ["/create/studio", "Craft Studios"]],
      Practise: [
        "/create/mixer", "/create/story-sayer", "/create/daily-task", "/create/studio/figure-timer",
        "/create/studio/colour-trainer", "/create/studio/ear-trainer", "/create/studio/rhythm-trainer",
      ],
      Check: ["/create/visual-feedback"],
      Tools: ["/create/studio/metronome", "/create/studio/chord-player", "/create/studio/recorder"],
    },
  },
  {
    title: "Learn",
    about: "Plan and understand a subject",
    apps: {
      "Start here": [["/learn/roadmap", "Study Plan"], "/learn/adaptive-tutor", "/learn/key-points"],
      Learn: [
        "/learn/course-builder", "/learn/knowledge-map", "/learn/how-to-be-1-percent", "/learn/topic-of-the-day",
        "/learn/resource-suggestor", "/learn/trends", "/learn/arxiv", ["/learn/reader", "Margin Reader"],
      ],
      Tools: [
        "/learn/topic-suggestions", "/learn/pareto-topics", ["/learn/tasks", "Learning Tasks"], "/learn/milestones",
      ],
    },
  },
  {
    title: "Remember",
    about: "Make what you learn stay",
    apps: {
      "Start here": [["/remember/memory-revision", "Spaced Revision"], ["/remember/memory", "Memory Drills"], "/remember/memory/palace"],
      Practise: ["/remember/memory-helper", "/remember/memory-questions"],
      Check: ["/remember/memory-quiz"],
    },
  },
  {
    title: "Test yourself",
    about: "Check what you really know",
    apps: {
      "Start here": ["/test-yourself/mcq", "/test-yourself/grader", "/test-yourself/mastery"],
      Practise: ["/test-yourself/theoretical", "/test-yourself/challenges"],
      Check: [["/test-yourself/brain-check-in", "Brain Check-in"], "/test-yourself/scores"],
      Tools: ["/test-yourself/expert-answer", "/test-yourself/solve-mcq"],
    },
  },
  {
    title: "Wellbeing",
    about: "Feelings, sleep, movement and food",
    apps: {
      "Start here": [["/wellbeing/feel", "Feeling Exercises"], "/wellbeing/feel/stress", ["/wellbeing/body", "Body Basics"]],
      Practise: [
        "/wellbeing/feel/pause", "/wellbeing/feel/wait", "/wellbeing/feel/bounce-back", "/wellbeing/body/sleep", ["/wellbeing/body/timer", "Exercise Timers"],
        "/wellbeing/martial-arts",
      ],
      Check: ["/wellbeing/feel/check-in", "/wellbeing/feel/patterns", "/path/recovery"],
      Tools: ["/wellbeing/motivation", "/wellbeing/food-diary", "/wellbeing/nutrition", "/wellbeing/ingredients", "/wellbeing/recipe-finder"],
    },
  },
  {
    title: "Work and money",
    about: "Jobs, interviews and budgets",
    apps: {
      "Start here": ["/work/career", ["/work/career/cv", "CV Builder"], ["/money", "Money First Step"]],
      Learn: ["/work/career/choose", ["/money/practice", "Money Practice Month"]],
      Practise: ["/work/interview", ["/work/projects", "Project Recommender"]],
      Tools: [["/money/budget", "Budget"], ["/money/calculators", "Money Calculators"], "/path/known"],
    },
  },
  {
    title: "Organise",
    about: "Tasks, schedule, notes and reviews",
    apps: {
      "Start here": ["/tasks", "/tasks/daily-schedule", "/organise/notes"],
      Check: ["/organise/review", "/organise/log"],
      Tools: [
        "/tasks/reminders", "/tasks/counters", "/tasks/promise-land", "/organise/promises", "/organise/practice-log",
        "/path/map", "/path/coach", "/organise/trip-checklist",
      ],
    },
  },
  {
    title: "Utilities",
    about: "Search, diagrams, files and speech",
    apps: {
      "Start here": ["/utilities/web-search", "/utilities/diagram", "/utilities/vision"],
      Tools: [
        "/utilities/charts", "/utilities/markdown-viewer", "/utilities/live-transcription", "/utilities/text-to-speech", "/utilities/ai-detector",
        ["/utilities/rss/viewer", "RSS Reader"],
      ],
    },
  },
];

/**
 * Addresses that moved, old to new, copied from the permanent redirects in next.config.ts. The page
 * list an admin stores keeps the old address of a page seeded before a move, so the catalogue hides
 * that row whenever its new address is already listed. `catalog.test.ts` checks this list against
 * next.config.ts, so the two cannot drift.
 */
export const MOVED_ADDRESSES: ReadonlyArray<readonly [from: string, to: string]> = [
  ["/tools/web-search", "/utilities/web-search"],
  ["/tools/diagram", "/utilities/diagram"],
  ["/tools/vision", "/utilities/vision"],
  ["/tools/charts", "/utilities/charts"],
  ["/tools/markdown-viewer", "/utilities/markdown-viewer"],
  ["/tools/live-transcription", "/utilities/live-transcription"],
  ["/tools/text-to-speech", "/utilities/text-to-speech"],
  ["/tools/ai-detector", "/utilities/ai-detector"],
  ["/tools/rss", "/utilities/rss"],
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
  ["/gym/check", "/test-yourself/brain-check-in"],
  ["/learning/challenges", "/test-yourself/challenges"],
  ["/notes", "/organise/notes"],
  ["/growth/review", "/organise/review"],
  ["/growth/log", "/organise/log"],
  ["/tools/trip-checklist", "/organise/trip-checklist"],
  ["/people/promises", "/organise/promises"],
  ["/practice/practice-log", "/organise/practice-log"],
  ["/gym/feel", "/wellbeing/feel"],
  ["/body", "/wellbeing/body"],
  ["/learning/motivation", "/wellbeing/motivation"],
  ["/tools/food-diary", "/wellbeing/food-diary"],
  ["/tools/nutrition", "/wellbeing/nutrition"],
  ["/tools/ingredients", "/wellbeing/ingredients"],
  ["/tools/recipe-finder", "/wellbeing/recipe-finder"],
  ["/practice/martial-arts", "/wellbeing/martial-arts"],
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
 * Tabs and set-up screens of another app. The catalogue offers only the parent; search still
 * finds both. A board that saved one of these shows the parent.
 */
export const FOLDED_APPS: Record<string, string> = {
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
  "/utilities/rss/manager": "/utilities/rss/viewer",
  "/wellbeing/motivation/quote": "/wellbeing/motivation",
  "/wellbeing/motivation/reflect": "/wellbeing/motivation",
  "/learning/knowledge-map?tool=skills": "/learn/knowledge-map",
  "/learning/tasks?tool=guide": "/learn/tasks",
  "/learning/roadmap?tool=daily-plan": "/learn/roadmap",
  "/learning/roadmap?tool=now": "/learn/roadmap",
  "/learning/adaptive-tutor?tool=prompts": "/learn/adaptive-tutor",
  "/learning/topic-suggestions?tool=subtopics": "/learn/topic-suggestions",
  "/learning/memory-revision/sets": "/remember/memory-revision",
  "/tools/rss/manager": "/utilities/rss/viewer",
  "/learning/motivation/quote": "/wellbeing/motivation",
  "/learning/motivation/reflect": "/wellbeing/motivation",
};

/** Overviews, history and set-up: not offered as apps. A board that already saved one keeps it. */
export const HIDDEN_APPS: ReadonlySet<string> = new Set([
  "/gym", "/gym/work", "/gym/progress", "/growth", "/path", "/start", "/learning/sessions", "/utilities",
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
