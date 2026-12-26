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
    title: "Daily Schedule",
    description: "Set recurring daily tasks at the times you choose. The list resets at midnight, with streaks, completion rates, and charts.",
    href: "/tasks/daily-schedule",
    category: "Tools",
    tags: ["daily schedule", "routine", "habits", "streaks", "charts", "metrics", "productivity"]
  },
  {
    id: "notes",
    title: "Notes",
    description: "Markdown notes with live preview, folders, [[wikilinks]], backlinks and #tags, saved as .md files in your notes folder.",
    href: "/notes",
    category: "Tools",
    tags: ["notes", "markdown", "writing", "obsidian", "notion", "brain dump", "quick capture", "productivity"]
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
    id: "my-words",
    title: "My Words",
    description: "Review the words you saved with spaced repetition.",
    href: "/linguistic/words",
    category: "Education",
    tags: ["linguistic", "vocabulary", "review", "language", "education"]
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
    title: "Lesson Tutor",
    description: "Pick a topic and an AI tutor teaches it step by step, with check questions and feedback on your answers.",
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
    description: "Check the vitamins, minerals, and macros in a label, a meal photo, or a list of foods.",
    href: "/tools/nutrition",
    category: "Tools",
    tags: ["tools", "nutrition", "vitamins", "minerals", "health", "food"]
  },
  {
    id: "recipe-finder",
    title: "What Can I Cook?",
    description: "Show a photo of your fridge or pantry, or list what you have, and get recipes you can make.",
    href: "/tools/recipe-finder",
    category: "Tools",
    tags: ["tools", "recipes", "cooking", "food", "meals", "pantry"]
  },
  {
    id: "social-posts",
    title: "Social Media Post Generator",
    description: "Turn one idea into ready-to-paste posts that fit the platform and sound like you.",
    href: "/tools/social-posts",
    category: "Tools",
    tags: ["tools", "social", "content", "marketing", "posts"]
  },
  {
    id: "prompt-generator",
    title: "Prompt Generator",
    description: "Describe the job you want an AI to do and get a system prompt you can paste in.",
    href: "/tools/prompt-generator",
    category: "Tools",
    tags: ["tools", "prompt", "persona", "llm", "writing"]
  },
  {
    id: "ai-detector",
    title: "AI Detector",
    description: "Estimate how AI-written a text reads, see why, and rewrite it in a natural voice.",
    href: "/tools/ai-detector",
    category: "Tools",
    tags: ["tools", "ai", "detect", "detector", "humanize", "rewrite", "writing"]
  },
  {
    id: "diagram",
    title: "Diagram Generator",
    description: "Describe a process or system in words and get an editable diagram.",
    href: "/tools/diagram",
    category: "Tools",
    tags: ["tools", "diagram", "mermaid", "drawio", "visualization"]
  },
  {
    id: "creative-assets",
    title: "Creative Assets",
    description: "Get names, slogans, hashtags or titles to choose from, each with the reason it works.",
    href: "/tools/creative-assets",
    category: "Tools",
    tags: ["tools", "creative", "marketing", "branding", "content"]
  },
  {
    id: "charts",
    title: "Chart.js Generator",
    description: "Turn your numbers into a chart you can download or paste into a web page.",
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
    description: "Score your answer, see what to fix first, and compare it with a stronger one.",
    href: "/practice/grader",
    category: "Practice",
    tags: ["practice", "assessment", "grading", "feedback", "education"]
  },
  {
    id: "conceptual-bridge",
    title: "Conceptual Bridge Builder",
    description: "Connect two seemingly unrelated concepts through deep structural analogies.",
    href: "/chat/agents?agent=builtin-bridge",
    category: "Learning",
    tags: ["practice", "analogy", "reasoning", "learning", "education"]
  },
  {
    id: "puzzle",
    title: "Puzzle Generator",
    description: "Sharpen your reasoning with a fresh puzzle, hints when you are stuck, and feedback on your logic.",
    href: "/practice/puzzle",
    category: "Practice",
    tags: ["practice", "puzzle", "logic", "reasoning", "education"]
  },
  {
    id: "riddle",
    title: "Riddle Generator",
    description: "Practise thinking sideways with riddles, hints when you are stuck, and feedback on every guess.",
    href: "/practice/riddle",
    category: "Practice",
    tags: ["practice", "riddle", "brain-teaser", "reasoning", "education"]
  },
  {
    id: "debate",
    title: "Debate Engine",
    description: "Practise defending a position against an AI opponent and get a judge's verdict.",
    href: "/practice/debate",
    category: "Practice",
    tags: ["practice", "debate", "argumentation", "rhetoric", "education"]
  },
  {
    id: "clarity-trainer",
    title: "Say It Straight",
    description: "Make your point first, in fewer words: rehearse a work situation and see what to cut.",
    href: "/practice/clarity-trainer",
    category: "Practice",
    tags: ["practice", "communication", "writing", "clarity", "education"]
  },
  {
    id: "executive-eq",
    title: "Executive EQ Simulator",
    description: "Practise saying hard things tactfully in a simulated senior meeting, with private coaching.",
    href: "/practice/executive-eq",
    category: "Practice",
    tags: ["practice", "eq", "leadership", "communication", "education"]
  },
  {
    id: "negotiation",
    title: "Negotiation Practice",
    description: "Rehearse a money or terms conversation before the real one, with a coach at your side.",
    href: "/practice/negotiation",
    category: "Practice",
    tags: ["practice", "negotiation", "communication", "strategy", "education"]
  },
  {
    id: "joke-coach",
    title: "Joke Coach",
    description: "Make your joke land: see what to fix, get a stronger version, and practise telling it.",
    href: "/practice/joke-coach",
    category: "Practice",
    tags: ["practice", "comedy", "writing", "jokes", "education"]
  },
  {
    id: "battleground",
    title: "Battleground Simulator",
    description: "Practise deciding under pressure against an opponent that adapts, with every move scored and coached.",
    href: "/practice/battleground",
    category: "Practice",
    tags: ["practice", "strategy", "simulation", "game", "education"]
  },
  {
    id: "foresight-trainer",
    title: "Foresight Trainer",
    description: "Practise seeing consequences before they happen: decide, explain why, and learn what you missed.",
    href: "/practice/foresight-trainer",
    category: "Practice",
    tags: ["practice", "foresight", "decision", "strategy", "education"]
  },
  {
    id: "guess-game",
    title: "Guess Game",
    description: "Train deductive thinking: narrow down a hidden answer with yes/no questions and clues.",
    href: "/practice/guess-game",
    category: "Practice",
    tags: ["practice", "game", "guessing", "trivia", "education"]
  },
  {
    id: "observation-trainer",
    title: "Observation Trainer",
    description: "Train your eye: look at a picture, write what you noticed, then see what you missed.",
    href: "/practice/observation-trainer",
    category: "Practice",
    tags: ["practice", "observation", "vision", "training", "education"]
  },
  {
    id: "interview",
    title: "Interview Simulator",
    description: "Practise for a real job interview: one question at a time, a score with a stronger answer, and a report of what to work on.",
    href: "/practice/interview",
    category: "Practice",
    tags: ["practice", "interview", "mock", "career", "simulation", "education"]
  },
  {
    id: "practice-log",
    title: "Practice Log & Timer",
    description: "Log practice sessions, run a round timer, and see your weekly minutes and streaks for a physical or creative skill.",
    href: "/practice/practice-log",
    category: "Practice",
    tags: ["practice", "log", "timer", "rounds", "streak", "skills", "sport", "drawing", "music"]
  },
  {
    id: "daily-task",
    title: "Task of the Day",
    description: "One small practice task for your subject today. Pick from three, and repeat or adjust your last five.",
    href: "/practice/daily-task",
    category: "Practice",
    tags: ["practice", "daily", "task", "today", "karate", "music", "skills"]
  },
  {
    id: "martial-arts",
    title: "Boxing Coach",
    description: "Learn basic boxing alone: a session for today, a technique path, and pass tests you check yourself.",
    href: "/practice/martial-arts",
    category: "Practice",
    tags: ["practice", "boxing", "martial arts", "coach", "training", "sport", "skills"]
  },
  {
    id: "visual-feedback",
    title: "Visual Feedback",
    description: "Photograph your practice, get the next thing to fix and a drill, then retake it to check.",
    href: "/practice/visual-feedback",
    category: "Practice",
    tags: ["practice", "feedback", "vision", "photo", "critique", "drawing", "technique", "skills"]
  },
  {
    id: "milestones",
    title: "Milestones & Portfolio",
    description: "Define observable level-up milestones for a skill, attach evidence, and keep a portfolio of what you can do.",
    href: "/learning/milestones",
    category: "Education",
    tags: ["learning", "milestones", "progress", "portfolio", "evidence", "skills", "education"]
  },
  {
    id: "learning",
    title: "Learning",
    description: "AI-powered learning tools: quick explanations, course builder, key points, Feynman simplifications, and more.",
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
    id: "story-sayer",
    title: "Story Sayer",
    description: "Learn topics as one growing story that keeps the facts and how they connect.",
    href: "/learning/story-sayer",
    category: "Education",
    tags: ["learning", "memory", "story", "retention", "study", "education"]
  },
  {
    id: "memory-helper",
    title: "Memory: Create mnemonics",
    description: "Transform complex data into structured mnemonics and a spaced retention plan.",
    href: "/learning/memory-helper",
    category: "Education",
    tags: ["learning", "memory", "mnemonics", "study", "education"]
  },
  {
    id: "memory-question-bank",
    title: "Memory: Question bank",
    description: "Generate memory recall questions from your content and keep them in one bank.",
    href: "/learning/memory-questions",
    category: "Education",
    tags: ["learning", "memory", "questions", "flashcards", "study", "education"]
  },
  {
    id: "memory-revision",
    title: "Memory",
    description: "Everything due for review today: saved mnemonic sets and quiz questions.",
    href: "/learning/memory-revision",
    category: "Education",
    tags: ["learning", "memory", "revision", "retention", "study", "education"]
  },
  {
    id: "memory-quiz",
    title: "Memory: Quiz",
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
    href: "/learning/knowledge-map?tool=skills",
    category: "Education",
    tags: ["learning", "skills", "architecture", "progression", "education"]
  },
  {
    id: "tutor",
    title: "Adaptive Tutor",
    description: "Personalized explanations adapted to your level, learning style, and current scenario.",
    href: "/learning/adaptive-tutor",
    category: "Education",
    tags: ["learning", "tutor", "adaptive", "explanation", "education"]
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
    href: "/learning/tasks?tool=guide",
    category: "Education",
    tags: ["learning", "guides", "tasks", "mentor", "education"]
  },
  {
    id: "guide-daily-plan",
    title: "Daily Study Plan",
    description: "Generate a detailed daily study plan with a structured roadmap and gap analysis.",
    href: "/learning/roadmap?tool=daily-plan",
    category: "Education",
    tags: ["learning", "guides", "plan", "schedule", "education"]
  },
  {
    id: "guide-project-blueprint",
    title: "Project Blueprint",
    description: "Generate a unique, industry-specific project blueprint with requirements and validation.",
    href: "/learning/projects?tool=blueprint",
    category: "Education",
    tags: ["learning", "guides", "project", "blueprint", "education"]
  },
  {
    id: "guide-suggest-projects",
    title: "Project Suggestions",
    description: "Generate strategic project use cases for a technology and industry pairing.",
    href: "/learning/projects?tool=ideas",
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
    href: "/learning/adaptive-tutor?tool=prompts",
    category: "Education",
    tags: ["learning", "tutor", "prompts", "templates", "education"]
  },
  {
    id: "explainer",
    title: "Explainer",
    description: "AI-powered tools for explaining, simplifying, and mastering any topic.",
    href: "/chat/agents?agent=builtin-explain",
    category: "Education",
    tags: ["learning", "explainer", "tutorial", "study", "education"]
  },
  {
    id: "explainer-quick-explain",
    title: "Quick Explain",
    description: "Get a structured explanation of any topic, tuned to your expertise level.",
    href: "/chat/agents?agent=builtin-explain",
    category: "Education",
    tags: ["learning", "explainer", "explain", "study", "education"]
  },
  {
    id: "course-builder",
    title: "Course Builder",
    description: "Build a topic one chapter at a time. Ask for the next chapter, and say what you expect in it.",
    href: "/learning/course-builder",
    category: "Education",
    tags: ["learning", "course", "tutorial", "chapters", "study", "education"]
  },
  {
    id: "key-points",
    title: "Key Points",
    description: "See the main points of a topic first, then expand only the ones you want explained.",
    href: "/learning/key-points",
    category: "Education",
    tags: ["learning", "key points", "concepts", "study", "education"]
  },
  {
    id: "explainer-feynman",
    title: "Feynman Explainer",
    description: "Simplify jargon-heavy concepts with child-friendly metaphors and analogies.",
    href: "/chat/agents?agent=builtin-feynman",
    category: "Education",
    tags: ["learning", "explainer", "feynman", "simplify", "study", "education"]
  },
  {
    id: "explainer-socratic",
    title: "Socratic Mentor",
    description: "Guided questions and hints that lead you to the crux of a topic, without giving the answer away.",
    href: "/chat/agents?agent=builtin-socratic",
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
    id: "trends",
    title: "Trends & Latest News",
    description: "Search the latest news on any topic, in the time window you choose, with a summary and links to the stories.",
    href: "/learning/trends",
    category: "Education",
    tags: ["learning", "news", "trends", "latest", "current events", "education"]
  },
  {
    id: "arxiv",
    title: "arXiv Papers",
    description: "Find research papers on arXiv for your interest, read them, and ask questions about them.",
    href: "/learning/arxiv",
    category: "Education",
    tags: ["learning", "research", "papers", "arxiv", "reading", "education"]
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
    id: "pareto-topics",
    title: "80/20 Topics",
    description: "Find the handful of topics that cover most of the day-to-day work in a field.",
    href: "/learning/pareto-topics",
    category: "Education",
    tags: ["learning", "pareto", "priorities", "topics", "education"]
  },
  {
    id: "subtopic-lister",
    title: "Break down a topic",
    description: "Suggest your next subtopics from what you have learned.",
    href: "/learning/topic-suggestions?tool=subtopics",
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
    title: "Next Topics",
    description: "Next-topic recommendations that build on what you know, without repeating past ideas.",
    href: "/learning/topic-suggestions",
    category: "Education",
    tags: ["learning", "topics", "suggestions", "education"]
  },
  {
    id: "what-to-do-now",
    title: "What To Do Now",
    description: "Pick one concrete study step for the time and energy you have right now.",
    href: "/learning/roadmap?tool=now",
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
    id: "chat",
    title: "Chat",
    description: "Chat with the Assistant, a Tutor, your own agents and shared ones. Saved conversations are kept.",
    href: "/chat",
    category: "Tools",
    tags: ["chat", "agent", "persona", "chatbot", "tutor", "assistant"]
  },
  {
    id: "reminders",
    title: "Reminders",
    description: "Repeat reminders every few minutes, hours, or days, within your active hours and weekdays.",
    href: "/tasks/reminders",
    category: "Tools",
    tags: ["tools", "reminders", "productivity", "schedule"]
  },
  {
    id: "counter-countdown",
    title: "Counter & Countdown",
    description: "Count toward a target, such as 8 glasses of water, or run a timed countdown with pause and reset.",
    href: "/tasks/counters",
    category: "Tools",
    tags: ["tools", "counter", "timer", "countdown"]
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
    description: "Type or paste text and hear it read aloud with your browser's voices. Each reading is saved to your speech history.",
    href: "/tools/text-to-speech",
    category: "Tools",
    tags: ["tools", "speech", "audio", "accessibility"]
  },
  {
    id: "web-search",
    title: "Web Search",
    description: "Get direct links to real pages, to check a fact or find a source.",
    href: "/tools/web-search",
    category: "Tools",
    tags: ["tools", "search", "web", "research"]
  },
  {
    id: "rss",
    title: "RSS Reader",
    description: "Follow blogs and news sites and read their new posts in one quiet place.",
    href: "/tools/rss",
    category: "Tools",
    tags: ["tools", "rss", "feeds", "reading"]
  },
  {
    id: "gym-today",
    title: "Mind Gym",
    description: "One short exercise a day for creativity, thinking and feelings.",
    href: "/gym",
    category: "Education",
    tags: ["mind gym", "daily", "creativity", "iq", "eq"]
  },
  {
    id: "gym-create",
    title: "Create",
    description: "Exercises that help you have more and better ideas.",
    href: "/gym/create",
    category: "Education",
    tags: ["creativity", "ideas"]
  },
  {
    id: "gym-studio",
    title: "Studio",
    description: "Practise art, music, writing or any other field.",
    href: "/gym/studio",
    category: "Education",
    tags: ["art", "music", "drawing", "writing"]
  },
  {
    id: "gym-think",
    title: "Think",
    description: "Train logic, patterns, focus and judgement.",
    href: "/gym/think",
    category: "Education",
    tags: ["logic", "puzzles", "reasoning", "iq"]
  },
  {
    id: "gym-feel",
    title: "Feel",
    description: "Name feelings, calm down and practise conversations.",
    href: "/gym/feel",
    category: "Education",
    tags: ["eq", "emotions", "empathy"]
  },
  {
    id: "gym-session",
    title: "Daily brain session",
    description: "Review, memory and thinking in about 15 minutes.",
    href: "/gym/session",
    category: "Education",
    tags: ["memory", "brain", "daily"]
  },
  {
    id: "gym-memory",
    title: "Memory Gym",
    description: "Train recall with words, numbers, names, lists and a memory palace.",
    href: "/gym/memory",
    category: "Education",
    tags: ["memory", "memory palace", "recall"]
  },
  {
    id: "gym-check",
    title: "Brain check-in",
    description: "A short test to compare your own memory, speed and reasoning over time.",
    href: "/gym/check",
    category: "Education",
    tags: ["memory", "speed", "progress"]
  },
  {
    id: "path-today",
    title: "My Path",
    description: "Your goal and one clear thing to do today.",
    href: "/path",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-map",
    title: "Path map",
    description: "The stages from today to the top of your field.",
    href: "/path/map",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-mastery",
    title: "Mastery",
    description: "Prove your field topic by topic.",
    href: "/path/mastery",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-scores",
    title: "Scoreboard",
    description: "Track the results that matter in your field.",
    href: "/path/scores",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-situations",
    title: "Real situations",
    description: "Practise the moments that count.",
    href: "/path/situations",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-recovery",
    title: "Body and recovery",
    description: "Sleep, energy, soreness and training load.",
    href: "/path/recovery",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-coach",
    title: "Coach circle",
    description: "Let a mentor follow your progress and comment.",
    href: "/path/coach",
    category: "Education",
    tags: ["my path", "career", "goal"]
  },
  {
    id: "path-known",
    title: "Get known",
    description: "Build real work and a reputation.",
    href: "/path/known",
    category: "Education",
    tags: ["my path", "career", "goal"]
  }
];