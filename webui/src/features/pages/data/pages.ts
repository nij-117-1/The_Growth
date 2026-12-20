// src/features/pages/data/pages.ts
/**
 * Static registry of available application pages.
 * Centralized configuration for dashboard navigation cards - edit this file to add/remove pages.
 */

import { Page } from "../types/page";

export const pages: Page[] = [
  {
    id: "tasks",
    title: "Tasks",
    description: "Capture tasks in plain words, like “Call Ravi tomorrow p1 #Work”, then organise them by project, label, date, and priority.",
    href: "/tasks",
    category: "Tools",
    tags: ["tasks", "todo", "productivity", "planning", "projects"]
  },
  {
    id: "habits",
    title: "Habits",
    description: "Track daily, weekday, and weekly habits, or count toward a target. See streaks, a year heatmap, and charts.",
    href: "/habits",
    category: "Tools",
    tags: ["habits", "streaks", "charts", "metrics", "productivity"]
  },
  {
    id: "notes",
    title: "Notes",
    description: "Markdown notes with live preview, folders, [[wikilinks]], backlinks and #tags, saved as .md files in your notes folder.",
    href: "/notes",
    category: "Tools",
    tags: ["notes", "markdown", "writing", "obsidian", "notion", "productivity"]
  },
  {
    id: "linguistic",
    title: "Linguistic",
    description: "AI-powered language tools: idiomatic expressions with meaning, cultural context, and real-world usage.",
    href: "/linguistic",
    category: "Education",
    tags: ["linguistic", "language", "idioms", "learning", "education"]
  },
  {
    id: "idioms",
    title: "Idioms",
    description: "Learn an idiomatic expression in a target language with meaning, pronunciation, and a dialogue.",
    href: "/linguistic/idioms",
    category: "Education",
    tags: ["linguistic", "idioms", "language", "expressions", "education"]
  },
  {
    id: "word-of-the-day",
    title: "Word of the Day",
    description: "Discover a rich word from a target language with pronunciation, morphology, and history.",
    href: "/linguistic/word-of-the-day",
    category: "Education",
    tags: ["linguistic", "word", "language", "vocabulary", "education"]
  },
  {
    id: "translator",
    title: "Translator",
    description: "Contextual translation with a chosen tone, reference material, and cultural notes.",
    href: "/linguistic/translator",
    category: "Education",
    tags: ["linguistic", "translator", "translation", "language", "education"]
  },
  {
    id: "simulator",
    title: "Simulator",
    description: "Behavioral simulations: put a persona in a scenario, deliver your line, and see how they think, act, and reply.",
    href: "/linguistic/simulator",
    category: "Education",
    tags: ["linguistic", "simulator", "roleplay", "conversation", "education"]
  },
  {
    id: "sentence-of-the-day",
    title: "Sentence of the Day",
    description: "Discover the daily featured sentence in a target language with grammar, culture, and variations.",
    href: "/linguistic/sentence-of-the-day",
    category: "Education",
    tags: ["linguistic", "sentence", "language", "grammar", "education"]
  },
  {
    id: "rewriter",
    title: "Rewriter",
    description: "Rewrite text to improve quality, adjust tone, or change structure while preserving the original intent.",
    href: "/linguistic/rewriter",
    category: "Education",
    tags: ["linguistic", "rewriter", "writing", "language", "education"]
  },
  {
    id: "lesson",
    title: "Language Lesson",
    description: "Generate a scaffolded language lesson tuned to your CEFR level, learning focus, and theme.",
    href: "/linguistic/lesson",
    category: "Education",
    tags: ["linguistic", "lesson", "language", "learning", "education"]
  },
  {
    id: "poet-engine",
    title: "Poet Engine",
    description: "Explain the 'Soul' of a word using AI-driven poetic philology — etymology, poetry, and metaphor.",
    href: "/linguistic/poet-engine",
    category: "Education",
    tags: ["linguistic", "poetry", "language", "words", "education"]
  },
  {
    id: "language-tester",
    title: "Language Tester",
    description: "Generate personalized MCQs, fill-in-the-blank, translation challenges, and coached roleplays at your CEFR level.",
    href: "/linguistic/language-tester",
    category: "Education",
    tags: ["linguistic", "assessment", "language", "quiz", "education"]
  },
  {
    id: "roleplay",
    title: "Roleplay",
    description: "Step into a scene with any persona you describe and hold an in-character conversation.",
    href: "/linguistic/roleplay",
    category: "Education",
    tags: ["linguistic", "roleplay", "conversation", "language", "education"]
  },
  {
    id: "tools",
    title: "Tools",
    description: "AI-powered productivity tools: convert images, write content, generate diagrams and charts, and check food labels.",
    href: "/tools",
    category: "Tools",
    tags: ["tools", "productivity", "content", "diagrams", "charts", "vision"]
  },
  {
    id: "vision-converter",
    title: "Vision Converter",
    description: "Convert an uploaded image into high-quality, well-structured Markdown.",
    href: "/tools/vision",
    category: "Tools",
    tags: ["tools", "vision", "image", "markdown", "ocr"]
  },
  {
    id: "ingredients",
    title: "Ingredients Checker",
    description: "Snap a photo of a product's ingredients list for a nutritional health analysis.",
    href: "/tools/ingredients",
    category: "Tools",
    tags: ["tools", "ingredients", "health", "nutrition", "food"]
  },
  {
    id: "nutrition",
    title: "Vitamin & Nutrition Checker",
    description: "Check the vitamins, minerals, and macros in a nutrition label, a meal photo, or a list of foods.",
    href: "/tools/nutrition",
    category: "Tools",
    tags: ["tools", "nutrition", "vitamins", "minerals", "health", "food"]
  },
  {
    id: "recipe-finder",
    title: "What Can I Cook?",
    description: "Show a photo of your fridge or pantry, or list what you have, and get recipes you can make with it.",
    href: "/tools/recipe-finder",
    category: "Tools",
    tags: ["tools", "recipes", "cooking", "food", "meals", "pantry"]
  },
  {
    id: "social-posts",
    title: "Social Media Post Generator",
    description: "Generate platform-specific social posts with designer notes, matched to your brand voice.",
    href: "/tools/social-posts",
    category: "Tools",
    tags: ["tools", "social", "content", "marketing", "posts"]
  },
  {
    id: "prompt-generator",
    title: "Prompt Generator",
    description: "Generate or refine a full LLM system persona with a reproducible seed.",
    href: "/tools/prompt-generator",
    category: "Tools",
    tags: ["tools", "prompt", "persona", "llm", "writing"]
  },
  {
    id: "flexible-writer",
    title: "Flexible Writer",
    description: "Adopt any persona or rule set and transform your input data however you ask.",
    href: "/tools/flexible-writer",
    category: "Tools",
    tags: ["tools", "writer", "writing", "transform", "persona"]
  },
  {
    id: "ai-detector",
    title: "AI Detector",
    description: "Detect AI-written text, humanize it, then re-detect to verify — each step runs on click.",
    href: "/tools/ai-detector",
    category: "Tools",
    tags: ["tools", "ai", "detect", "detector", "humanize", "rewrite", "writing"]
  },
  {
    id: "diagram",
    title: "Diagram Generator",
    description: "Generate or refine Mermaid and Draw.io diagram code from natural language.",
    href: "/tools/diagram",
    category: "Tools",
    tags: ["tools", "diagram", "mermaid", "drawio", "visualization"]
  },
  {
    id: "creative-assets",
    title: "Creative Assets",
    description: "Generate names, hashtags, slogans, and SEO titles with explanations for each.",
    href: "/tools/creative-assets",
    category: "Tools",
    tags: ["tools", "creative", "marketing", "branding", "content"]
  },
  {
    id: "charts",
    title: "Chart.js Generator",
    description: "Generate a Chart.js HTML/JS visualization from raw data and style instructions.",
    href: "/tools/charts",
    category: "Tools",
    tags: ["tools", "charts", "chartjs", "data", "visualization"]
  },
  {
    id: "markdown-viewer",
    title: "Markdown Viewer",
    description: "Edit Markdown and instantly preview the rendered output.",
    href: "/tools/markdown-viewer",
    category: "Tools",
    tags: ["tools", "markdown", "viewer", "editor", "preview", "writing"]
  },
  {
    id: "live-transcription",
    title: "Live Transcription",
    description: "Record speech, see it transcribed as you talk, and turn the session into notes.",
    href: "/tools/live-transcription",
    category: "Tools",
    tags: ["tools", "transcription", "speech", "asr", "notes", "meeting", "lecture", "dictation"]
  },
  {
    id: "practice",
    title: "Practice",
    description: "Generate practice questions, get expert answers, and grade your performance with AI feedback.",
    href: "/practice",
    category: "Practice",
    tags: ["practice", "assessment", "questions", "grading", "education"]
  },
  {
    id: "mcq",
    title: "MCQ Generator",
    description: "Generate multiple-choice questions on any topic with answers and explanations.",
    href: "/practice/mcq",
    category: "Practice",
    tags: ["practice", "assessment", "questions", "mcq", "interview"]
  },
  {
    id: "theoretical",
    title: "Theoretical Questions",
    description: "Generate theoretical and open-ended questions on any topic.",
    href: "/practice/theoretical",
    category: "Practice",
    tags: ["practice", "assessment", "questions", "theory", "interview"]
  },
  {
    id: "expert-answer",
    title: "Expert Answer",
    description: "Ask a high-level question and get a comprehensive subject-matter-expert answer.",
    href: "/practice/expert-answer",
    category: "Practice",
    tags: ["practice", "assessment", "answers", "expert"]
  },
  {
    id: "solve-mcq",
    title: "Solve an MCQ",
    description: "Paste an existing multiple-choice question and get the correct option with the reasoning.",
    href: "/practice/solve-mcq",
    category: "Practice",
    tags: ["practice", "assessment", "mcq", "analysis"]
  },
  {
    id: "grader",
    title: "Performance Grader",
    description: "Grade a text or image answer against a target objective with a score and constructive feedback.",
    href: "/practice/grader",
    category: "Practice",
    tags: ["practice", "assessment", "grading", "feedback", "education"]
  },
  {
    id: "bias-inoculator",
    title: "Cognitive Bias Inoculator",
    description: "Train against cognitive biases with stealthy System 1 vs System 2 scenarios.",
    href: "/practice/bias-inoculator",
    category: "Practice",
    tags: ["practice", "bias", "reasoning", "psychology", "education"]
  },
  {
    id: "conceptual-bridge",
    title: "Conceptual Bridge Builder",
    description: "Connect two seemingly unrelated concepts through deep structural analogies.",
    href: "/practice/conceptual-bridge",
    category: "Practice",
    tags: ["practice", "analogy", "reasoning", "learning", "education"]
  },
  {
    id: "puzzle",
    title: "Puzzle Generator",
    description: "Personalized cognitive puzzles — riddles, logic grids, sequences, wordplay, and ciphers.",
    href: "/practice/puzzle",
    category: "Practice",
    tags: ["practice", "puzzle", "logic", "reasoning", "education"]
  },
  {
    id: "riddle",
    title: "Riddle Generator",
    description: "Adaptive riddles tuned to your topic and cognitive domain, with feedback on every answer.",
    href: "/practice/riddle",
    category: "Practice",
    tags: ["practice", "riddle", "brain-teaser", "reasoning", "education"]
  },
  {
    id: "socratic",
    title: "Socratic Challenger",
    description: "Stress-test your opinions with falsification questions, edge cases, and logical fallacy checks.",
    href: "/practice/socratic",
    category: "Practice",
    tags: ["practice", "socratic", "logic", "philosophy", "education"]
  },
  {
    id: "debate",
    title: "Debate Engine",
    description: "Build a debate persona, trade arguments with it, and get a judge's verdict.",
    href: "/practice/debate",
    category: "Practice",
    tags: ["practice", "debate", "argumentation", "rhetoric", "education"]
  },
  {
    id: "clarity-trainer",
    title: "Clarity Trainer",
    description: "Practice crisp communication on real scenarios and get verbosity, clarity, and rewrite feedback.",
    href: "/practice/clarity-trainer",
    category: "Practice",
    tags: ["practice", "communication", "writing", "clarity", "education"]
  },
  {
    id: "executive-eq",
    title: "Executive EQ Trainer",
    description: "Handle high-stakes executive meetings with NPCs, reading subtext and managing status.",
    href: "/practice/executive-eq",
    category: "Practice",
    tags: ["practice", "eq", "leadership", "communication", "education"]
  },
  {
    id: "negotiation",
    title: "Negotiation Practice",
    description: "Bargain with an AI opponent that tracks its internal position, and get tactic-by-tactic feedback.",
    href: "/practice/negotiation",
    category: "Practice",
    tags: ["practice", "negotiation", "communication", "strategy", "education"]
  },
  {
    id: "joke-coach",
    title: "Joke Coach",
    description: "Generate, evaluate, rewrite, classify, and practice jokes with crowd simulation feedback.",
    href: "/practice/joke-coach",
    category: "Practice",
    tags: ["practice", "comedy", "writing", "jokes", "education"]
  },
  {
    id: "battleground",
    title: "Battleground Simulator",
    description: "Fight a strategic battle of wits against an AI opponent across rounds with HP and resources.",
    href: "/practice/battleground",
    category: "Practice",
    tags: ["practice", "strategy", "simulation", "game", "education"]
  },
  {
    id: "foresight-trainer",
    title: "Foresight Trainer",
    description: "Step into immersive decision scenarios, make consequential choices, and grow your strategic thinking.",
    href: "/practice/foresight-trainer",
    category: "Practice",
    tags: ["practice", "foresight", "decision", "strategy", "education"]
  },
  {
    id: "guess-game",
    title: "Guess Game",
    description: "Guess a hidden mystery item using increasingly revealing hints, with an AI coach on your side.",
    href: "/practice/guess-game",
    category: "Practice",
    tags: ["practice", "game", "guessing", "trivia", "education"]
  },
  {
    id: "observation-trainer",
    title: "Observation Trainer",
    description: "Upload an image, report what you notice, and get scored on accuracy, relevance, and missed details.",
    href: "/practice/observation-trainer",
    category: "Practice",
    tags: ["practice", "observation", "vision", "training", "education"]
  },
  {
    id: "interview",
    title: "Interview Simulator",
    description: "Run a gated mock interview: session manager, question generator, answer review and progress tracking.",
    href: "/practice/interview",
    category: "Practice",
    tags: ["practice", "interview", "mock", "career", "simulation", "education"]
  },
  {
    id: "learning",
    title: "Learning",
    description: "AI-powered explainer tools: quick explanations, A-to-Z tutorials, Feynman simplifications, and more.",
    href: "/learning",
    category: "Education",
    tags: ["learning", "explainer", "tutorial", "study", "education"]
  },
  {
    id: "roadmap",
    title: "Roadmap Planner",
    description: "Generate AI-powered learning roadmaps with main points, subpoints, milestones, and progress tracking.",
    href: "/learning/roadmap",
    category: "Education",
    tags: ["roadmap", "learning", "planner", "study", "education"]
  },
  {
    id: "knowledge-map",
    title: "Knowledge Map",
    description: "Start from one point, write what you know, and grow a tree of branches from it.",
    href: "/learning/knowledge-map",
    category: "Education",
    tags: ["knowledge", "map", "mind map", "notes", "learning", "study"]
  },
  {
    id: "guides",
    title: "Learning Guides",
    description: "Guided tasks, daily study plans, project blueprints, and topic and project suggestions powered by AI.",
    href: "/learning/guides",
    category: "Education",
    tags: ["learning", "guides", "tasks", "planner", "education"]
  },
  {
    id: "memory-helper",
    title: "Memory Mnemonics",
    description: "Transform complex data into structured mnemonics and a spaced retention plan.",
    href: "/learning/memory-helper",
    category: "Education",
    tags: ["learning", "memory", "mnemonics", "study", "education"]
  },
  {
    id: "memory-question-bank",
    title: "Question Bank",
    description: "Generate memory recall questions from your content and keep them in one bank.",
    href: "/learning/memory-questions",
    category: "Education",
    tags: ["learning", "memory", "questions", "flashcards", "study", "education"]
  },
  {
    id: "memory-revision",
    title: "Memory Revision",
    description: "Saved mnemonic sets with retention steps, scheduled so you revisit them on time.",
    href: "/learning/memory-revision",
    category: "Education",
    tags: ["learning", "memory", "revision", "retention", "study", "education"]
  },
  {
    id: "memory-quiz",
    title: "Memory Quiz",
    description: "Random recall quiz from your question bank, scheduled so forgotten questions return first.",
    href: "/learning/memory-quiz",
    category: "Education",
    tags: ["learning", "memory", "quiz", "recall", "spaced repetition", "study", "education"]
  },
  {
    id: "motivation",
    title: "Motivation & Reflection",
    description: "Personalized motivational quotes and deep journaling prompts tuned to your emotional state.",
    href: "/learning/motivation",
    category: "Education",
    tags: ["learning", "motivation", "reflection", "journal", "education"]
  },
  {
    id: "projects",
    title: "Project Recommender",
    description: "Hands-on project ideas matched to your topic, scope, and difficulty level.",
    href: "/learning/projects",
    category: "Education",
    tags: ["learning", "projects", "practice", "build", "education"]
  },
  {
    id: "skill-architect",
    title: "Skill Architect",
    description: "Deconstruct a domain into its root skills and a level-wise progression tree with proof of mastery.",
    href: "/learning/skill-architect",
    category: "Education",
    tags: ["learning", "skills", "architecture", "progression", "education"]
  },
  {
    id: "tutor",
    title: "Adaptive Tutor",
    description: "Personalized explanations adapted to your level, learning style, and current scenario.",
    href: "/learning/tutor",
    category: "Education",
    tags: ["learning", "tutor", "adaptive", "explanation", "education"]
  },
  {
    id: "tutor-chat",
    title: "Tutor Chat",
    description: "A topic-scoped tutor chatbot that explains concepts and breaks them down each turn.",
    href: "/learning/tutor-chat",
    category: "Education",
    tags: ["learning", "chatbot", "tutor", "conversation", "education"]
  },
  {
    id: "analytics",
    title: "Analytics Dashboard",
    description: "View comprehensive metrics, user engagement statistics, and performance indicators.",
    href: "/dashboard/analytics",
    category: "Analytics",
    tags: ["metrics", "charts", "reports", "statistics", "graphs"]
  },
  {
    id: "users",
    title: "User Management",
    description: "Manage user accounts, roles, permissions, and access control settings.",
    href: "/dashboard/users",
    category: "Management",
    tags: ["users", "permissions", "admin", "accounts", "roles"]
  },
  {
    id: "settings",
    title: "System Settings",
    description: "Configure application preferences, integrations, and global system configurations.",
    href: "/dashboard/settings",
    category: "Configuration",
    tags: ["config", "preferences", "system", "setup", "options"]
  },
  {
    id: "billing",
    title: "Billing & Subscription",
    description: "Manage payment methods, view invoices, and upgrade subscription plans.",
    href: "/dashboard/billing",
    category: "Finance",
    tags: ["payments", "invoices", "subscription", "pricing", "billing"]
  },
  {
    id: "content",
    title: "Content Manager",
    description: "Create, edit, and publish content across your application and marketing channels.",
    href: "/dashboard/content",
    category: "Content",
    tags: ["cms", "posts", "articles", "media", "blog"]
  },
  {
    id: "api-keys",
    title: "API Keys",
    description: "Generate and manage API keys for third-party integrations and developer access.",
    href: "/dashboard/api-keys",
    category: "Development",
    tags: ["api", "keys", "integration", "developers", "webhooks"]
  },
  {
    id: "security",
    title: "Security Center",
    description: "Monitor security logs, configure 2FA, and manage audit trails.",
    href: "/dashboard/security",
    category: "Security",
    tags: ["logs", "audit", "2fa", "protection", "privacy"]
  },
  {
    id: "admin",
    title: "Admin Panel",
    description: "Manage users, pages, billing, and system settings.",
    href: "/admin",
    category: "Administration",
    tags: ["admin", "management", "settings", "users", "configuration"]
  },
  {
    id: "guide-tasks",
    title: "Guide Tasks",
    description: "Get mentor feedback and a set of actionable tasks that push you toward your goal.",
    href: "/learning/guides/task",
    category: "Education",
    tags: ["learning", "guides", "tasks", "mentor", "education"]
  },
  {
    id: "guide-daily-plan",
    title: "Daily Study Plan",
    description: "Generate a detailed daily study plan with a structured roadmap and gap analysis.",
    href: "/learning/guides/daily-plan",
    category: "Education",
    tags: ["learning", "guides", "plan", "schedule", "education"]
  },
  {
    id: "guide-project-blueprint",
    title: "Project Blueprint",
    description: "Generate a unique, industry-specific project blueprint with requirements and validation.",
    href: "/learning/guides/project-blueprint",
    category: "Education",
    tags: ["learning", "guides", "project", "blueprint", "education"]
  },
  {
    id: "guide-suggest-topics",
    title: "Topic Suggestions",
    description: "Get next-topic recommendations that build on your knowledge without repeating past suggestions.",
    href: "/learning/guides/suggest-topics",
    category: "Education",
    tags: ["learning", "guides", "topics", "suggestions", "education"]
  },
  {
    id: "guide-suggest-projects",
    title: "Project Suggestions",
    description: "Generate strategic project use cases for a technology and industry pairing.",
    href: "/learning/guides/suggest-projects",
    category: "Education",
    tags: ["learning", "guides", "projects", "ideas", "education"]
  },
  {
    id: "motivation-quote",
    title: "Motivational Quote",
    description: "Get a personalized quote matched to your emotional state and a micro-action to take.",
    href: "/learning/motivation/quote",
    category: "Education",
    tags: ["learning", "motivation", "quote", "education"]
  },
  {
    id: "motivation-reflect",
    title: "Reflection Journal",
    description: "Generate deep journaling prompts and a perspective shift for your mood and goals.",
    href: "/learning/motivation/reflect",
    category: "Education",
    tags: ["learning", "motivation", "journal", "reflection", "education"]
  },
  {
    id: "tutor-prompts",
    title: "Prompt Templates",
    description: "Manage the tutor persona system prompts stored by the Adaptive Tutor service.",
    href: "/learning/tutor/prompts",
    category: "Education",
    tags: ["learning", "tutor", "prompts", "templates", "education"]
  },
  {
    id: "explainer",
    title: "Explainer",
    description: "AI-powered tools for explaining, simplifying, and mastering any topic.",
    href: "/learning/explainer",
    category: "Education",
    tags: ["learning", "explainer", "tutorial", "study", "education"]
  },
  {
    id: "explainer-quick-explain",
    title: "Quick Explain",
    description: "Get a structured explanation of any topic, tuned to your expertise level.",
    href: "/learning/explainer/explain",
    category: "Education",
    tags: ["learning", "explainer", "explain", "study", "education"]
  },
  {
    id: "explainer-a-to-z",
    title: "A-to-Z Tutorial",
    description: "Generate a high-depth tutorial covering a topic from A to Z.",
    href: "/learning/explainer/atoz",
    category: "Education",
    tags: ["learning", "explainer", "tutorial", "a-to-z", "study", "education"]
  },
  {
    id: "explainer-a-to-z-roadmap",
    title: "A-to-Z Roadmap",
    description: "Build a structured A-to-Z roadmap with concept pointers for guided learning.",
    href: "/learning/explainer/atozpointer",
    category: "Education",
    tags: ["learning", "explainer", "roadmap", "concepts", "study", "education"]
  },
  {
    id: "explainer-feynman",
    title: "Feynman Explainer",
    description: "Simplify jargon-heavy concepts with child-friendly metaphors and analogies.",
    href: "/learning/explainer/feynman",
    category: "Education",
    tags: ["learning", "explainer", "feynman", "simplify", "study", "education"]
  },
  {
    id: "explainer-socratic",
    title: "Socratic Mentor",
    description: "Guided questions and hints that lead you to the crux of a topic, without giving the answer away.",
    href: "/learning/explainer/socratic",
    category: "Education",
    tags: ["learning", "explainer", "socratic", "questions", "study", "education"]
  },
  {
    id: "resource-suggestor",
    title: "Resource Suggestor",
    description: "Get personalized learning resources, a path summary, and next steps based on your background and goals.",
    href: "/learning/resource-suggestor",
    category: "Education",
    tags: ["learning", "resources", "books", "courses", "education"]
  },
  {
    id: "challenges",
    title: "Challenge Giver",
    description: "Get a challenge sized to what you are learning, then check your answer.",
    href: "/learning/challenges",
    category: "Education",
    tags: ["learning", "challenge", "practice", "quiz", "education"]
  },
  {
    id: "next-topic-suggestor",
    title: "Next Topic Suggestor",
    description: "Recommend the next topics to study, built on what you already know.",
    href: "/learning/next-topic-suggestor",
    category: "Education",
    tags: ["learning", "topics", "next", "study", "education"]
  },
  {
    id: "pareto-topics",
    title: "80/20 Topics",
    description: "Find the handful of topics that cover most of the day-to-day work in a field.",
    href: "/learning/pareto-topics",
    category: "Education",
    tags: ["learning", "pareto", "priorities", "topics", "education"]
  },
  {
    id: "subtopic-lister",
    title: "Subtopic Lister",
    description: "Suggest your next subtopics from what you have learned.",
    href: "/learning/subtopic-lister",
    category: "Education",
    tags: ["learning", "subtopics", "study", "education"]
  },
  {
    id: "learning-tasks",
    title: "Learning Tasks",
    description: "Keep a list of study tasks and track what you have finished.",
    href: "/learning/tasks",
    category: "Education",
    tags: ["learning", "tasks", "study", "productivity", "education"]
  },
  {
    id: "topic-of-the-day",
    title: "Topic of the Day",
    description: "Keep a list of broader topics and get a focused daily topic inside each one, with a small task for today.",
    href: "/learning/topic-of-the-day",
    category: "Education",
    tags: ["learning", "topic", "daily", "study", "education"]
  },
  {
    id: "topic-suggestions",
    title: "Topic Suggestions",
    description: "Next-topic recommendations that build on what you know, without repeating past ideas.",
    href: "/learning/topic-suggestions",
    category: "Education",
    tags: ["learning", "topics", "suggestions", "education"]
  },
  {
    id: "what-to-do-now",
    title: "What To Do Now",
    description: "Pick one concrete study step for the time and energy you have right now.",
    href: "/learning/what-to-do-now",
    category: "Education",
    tags: ["learning", "focus", "next-step", "study", "education"]
  },
  {
    id: "language-profiles",
    title: "Language Profiles",
    description: "Set the native and target language pair used by every language tool.",
    href: "/linguistic/language-profiles",
    category: "Education",
    tags: ["linguistic", "language", "profile", "settings", "education"]
  },
  {
    id: "confidence-builder",
    title: "Confidence Builder",
    description: "Take small, real-world steps to feel more confident. Rate your confidence before and after each task.",
    href: "/practice/confidence-builder",
    category: "Practice",
    tags: ["practice", "confidence", "communication", "habits"]
  },
  {
    id: "chatbot",
    title: "Chatbot",
    description: "Chat with a persona. Each persona has its own system prompt, model settings, and saved chats.",
    href: "/tools/chatbot",
    category: "Tools",
    tags: ["tools", "chat", "persona", "assistant"]
  },
  {
    id: "reminders",
    title: "Reminders",
    description: "Repeat reminders every few minutes, hours, or days, within your active hours and weekdays.",
    href: "/tools/reminders",
    category: "Tools",
    tags: ["tools", "reminders", "productivity", "schedule"]
  },
  {
    id: "counter-countdown",
    title: "Counter & Countdown",
    description: "Count toward a target, such as 8 glasses of water, or run a timed countdown with pause and reset.",
    href: "/tools/counter-countdown",
    category: "Tools",
    tags: ["tools", "counter", "timer", "countdown"]
  },
  {
    id: "brain-dump",
    title: "Brain Dump & Notes",
    description: "Get everything on your mind into one box, then search, tag with #hashtags, pin, and edit your notes.",
    href: "/tools/brain-dump",
    category: "Tools",
    tags: ["tools", "notes", "brain dump", "productivity"]
  },
  {
    id: "message-refiner",
    title: "Message Refiner",
    description: "Rewrite a draft message for the right tone, audience, and goal, with a subject line for emails.",
    href: "/tools/message-refiner",
    category: "Tools",
    tags: ["tools", "writing", "email", "tone"]
  },
  {
    id: "prompt-refiner",
    title: "Prompt Refiner",
    description: "Turn a rough prompt into a clearer, more specific one an AI model can follow reliably.",
    href: "/tools/prompt-refiner",
    category: "Tools",
    tags: ["tools", "prompt", "writing", "ai"]
  },
  {
    id: "text-to-speech",
    title: "Text to Speech",
    description: "Type or paste text and hear it read aloud.",
    href: "/tools/text-to-speech",
    category: "Tools",
    tags: ["tools", "speech", "audio", "accessibility"]
  },
  {
    id: "web-search",
    title: "Web Search",
    description: "Search the web with DuckDuckGo — no API key needed — and get clean page links, titles, and snippets.",
    href: "/tools/web-search",
    category: "Tools",
    tags: ["tools", "search", "web", "research"]
  },
  {
    id: "rss",
    title: "RSS Reader",
    description: "Read and manage your RSS feeds in one place.",
    href: "/tools/rss",
    category: "Tools",
    tags: ["tools", "rss", "feeds", "reading"]
  }
];