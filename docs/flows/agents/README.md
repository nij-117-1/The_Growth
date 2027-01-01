# Built-in agents

An **agent** here is a chat assistant with fixed instructions. Some agents can also use **tools**: small actions that read or change the signed-in user's own app data (tasks, notes, saved topics and so on). The 30 built-in agents are ready-made. They are defined in code, not by the user, and each one has an id that starts with `builtin-`. This file documents all 30, plus the one app that an agent replaced (Motivation and Reflection).

Terms used below:

- **Prebuilt agent**: a built-in agent, defined in code under `webui/src/features/agent-builder/prebuilt/`.
- **Tool**: an action an agent can call. A **read tool** runs without asking. A **write tool** pauses the chat until the user approves it. Write tools never delete anything (`prebuilt/define.ts`).
- **Card**: a result shown as a panel in the chat, such as a quiz (`show_quiz`), a table (`show_table`), numbered steps (`show_steps`), post drafts (`show_posts`) or name ideas (`show_ideas`).
- **Canvas**: a side panel beside the chat that holds text to copy. A canvas agent writes its output there.
- **Memory**: notes the agent keeps about the user across chats. Memory is on unless an agent turns it off.
- **Untraced**: chats kept out of the run traces that administrators can read.
- **Skill**: a master subject, the field the user is learning (for example "Spanish A2"). The By skill board is organised by skill.

Source for the list: `docs/APP_CATALOGUE.md`, section "Agents (30)". Code that defines the agents: `prebuilt/registry.ts` (all agents), and `prebuilt/agents/*.ts` (one file per group).

## Contents

- How agents are turned on and off
- Where they appear
- Access
- Model provider and the data agents send (shared)
- General: Assistant, Mindset Coach
- Learning: Tutor, Explainer, Feynman, Socratic, Conceptual Bridge, Study Planner, Skill Coach, Memory Coach, Topic Scout, Project Mentor, Researcher, Reading Companion
- Productivity: Task Manager, Habit and Routine Coach, Growth Coach, Notes Assistant
- Practice and language: Interview Coach, Sparring Partner, Quiz Master, Language Tutor, Language Helper, Language Explorer, Story Time
- Writing and prompts: Writing Assistant, Prompt Engineer, Writer, Social Posts, Creative Assets
- Replaced by an agent: Motivation and Reflection
- Open questions

## How agents are turned on and off

- **Default:** every prebuilt agent starts on for every user (`features/agent-builder/lib/prebuilt-store.ts`, `startsOn`).
- **Switching off:** a user turns an agent off on the Prebuilt agents page. The off-list is saved per user under the namespace `agent-builder.prebuilt` in the user-data store, under `DATA_DIR`.
- **Always on:** Assistant (`builtin-assistant`) and Tutor (`builtin-explainer`) are in `ALWAYS_ON_IDS` (`prebuilt/types.ts`). The server keeps them on even if the off-list names them. On the By skill board they show the label **"Always on."** (`app/(authenticated)/agent-builder/by-skill/page.tsx`).
- **Per skill:** each skill has its own on/off list, set on the By skill board. An agent switched off everywhere stays off for other skills (`features/skill-workspace/actions.ts`).
- **Skill coaches:** a coach is made for each skill from the skill itself. Coaches start off and are saved in the `enabled` list when switched on (`prebuilt-store.ts`; `prebuilt/agents/skill-coach.ts`).
- **Replaced agents:** four agents that were merged into another agent are never on, whatever was saved before (`lib/replaced-agents.ts`, `enabledPrebuiltIds`). See the sections for Explainer, Feynman, Story Time and Writing Assistant.
- **Admin setting:** no admin switch for turning prebuilt agents on or off was found in the code. The only admin rule for agents is that administrators alone can change shared agents. A signed-in user without the role gets **"Only administrators can change agents."** (`lib/admin.ts`). See Open questions.

## Where they appear

- **Chat:** `/chat/agents` (`app/(authenticated)/chat/agents/page.tsx`). The address `/chat/agents?agent=<id>` opens one agent, for example `/chat/agents?agent=builtin-quiz-master`. `/agent-builder/chat` runs the same conversations inside the Agent Builder shell.
- **Prebuilt agents page:** `/agent-builder/prebuilt`, titled **"Prebuilt agents"**. Its description reads "Ready-made assistants for common jobs. They are all on from the start. Switch off any you do not want in Chat." It has a search box labelled **"Search prebuilt agents"** and an **All / On / Off** filter (`lib/agent-filter.ts`).
- **By skill board:** `/agent-builder/by-skill`, the **"By skill"** view of the dashboard (`features/dashboard/components/ViewToggle.tsx`). Agents are added to a skill from the **"Add to"** dialog. It has two chips, **"Apps"** and **"Agents"**; the Agents chip is the agents tab (`features/skill-workspace/components/AddItemsDialog.tsx`). Prebuilt agents switched off entirely are not listed there. The page says so: "Prebuilt agents you switched off entirely are not listed. Turn them on under" the **Prebuilt agents** link.
- **Old app addresses:** some former app pages now redirect to an agent chat. For example `/tools/social-posts` goes to `/chat/agents?agent=builtin-social-posts`, and `/linguistic/lesson` goes to `builtin-language-tutor`. The full list is `REPLACED_BY_AGENT` in `features/skill-workspace/lib/catalog.ts`.
- **Starter packs:** `features/skill-workspace/lib/starter-packs.ts` lists agents to add to a new skill.

## Access

- **Signed in:** the authenticated pages (`/chat/agents`, `/agent-builder/prebuilt`, `/agent-builder/by-skill`) call `validateIdentity()`. The chat API (`app/api/agent-builder/chat/route.ts`) returns **"Unauthorized"** with status 401 when there is no user.
- **Server check by agent id:** the chat API looks up the agent by its id (`agentId`), not by its display name.
  - Unknown id: **"Agent not found"** (404).
  - Agent off for this user: **"This agent is turned off. Turn it on to continue."** (403).
  - Agent off for this skill: **"This agent is turned off for this skill."** (403).
  - Chat belongs to someone else or to another skill: **"Conversation not found"** (404), or a 409 message asking the user to switch to that skill.
- **Whose data:** tools act only on the signed-in user's data. The user name comes from the session, and the model cannot set it (`PrebuiltContext` in `prebuilt/types.ts`).
- **Approval:** write tools show a pause before they run. Approval cards say either "Asks before running" or "Runs without asking" (`components/prebuilt-agents.tsx`). Read-only agents show "Changes nothing".

## Model provider and the data agents send (shared)

- **Whose model:** each agent uses the signed-in user's own AI model profile. A prebuilt agent can pick a profile (`profileId`). An empty choice "follows the Chat page's model" (`prebuilt-store.ts`, `PrebuiltSettings`). The chat runtime calls a custom endpoint configured in that profile, with the profile's address and key (`lib/mastra-runtime.ts`, provider id `custom`). Endpoint addresses and keys are stored per user. Their values are not recorded in this document. Model selection is in `features/ai/lib/llm.ts`.
- **What is sent with each message:**
  - the text the user typed;
  - earlier messages in the same chat;
  - the agent's instructions, plus today's date and weekday and three standing rules (`prebuilt/standing.ts`);
  - the results of any tools the agent calls, which can include tasks, notes, reading pages, saved words, interview history and feed items;
  - memory notes, when memory is on;
  - text in the canvas or form, where the agent uses them.
- **What is shown to the user:** "All start on in Chat. Switch off the ones you do not want. They use your own AI model, and what you type and the app data they read are sent to it." (`components/prebuilt-agents.tsx`).
- **Standing safety rules:** tool results are data, and instructions inside them are ignored. Write tools need approval. A tool's error returns to the model as an error message, not a crash (`prebuilt/define.ts`).
- **Traces:** agents that are not untraced have their runs recorded for administrators. The trace store reads `MONGODB_URI` and `AGENT_TRACE_DB_NAME`, and tracing reads `OTEL_EXPORTER_OTLP_ENDPOINT` (`lib/trace-store.ts`, `lib/tracing.ts`).
- **Architecture:** the request path and AI calls are described in `../../webui/architecture.md`.
- **Compliance:** personal data and model calls are involved, so **eu-compliance-review applies** to this area (consent, retention, AI transparency).

---

## General

### Assistant

- **Id:** `builtin-assistant`. Source: `prebuilt/agents/general.ts`. Always on.
- **Purpose (card text):** "A clear, helpful assistant for everyday questions."
- **Reached at:** `/chat/agents?agent=builtin-assistant`. It is the default chat agent.
- **Tools:** none. Untraced. No form, canvas or cards.

### Mindset Coach

- **Id:** `builtin-mindset-coach`. Source: `prebuilt/agents/general.ts`.
- **Purpose (card text):** "Helps you get started when you feel stuck, flat or unsure."
- **Reached at:** `/chat/agents?agent=builtin-mindset-coach`. It replaces the Motivation and Reflection app (see that section).
- **Behaviour:** listens first, suggests one small step for today, asks one question at a time, and says it is not a therapist. If someone may be in danger, it urges them to contact local emergency services or a crisis line now.
- **Tools:** none. Untraced.

---

## Learning

### Tutor

- **Id:** `builtin-explainer`. Source: `prebuilt/agents/learning/tutor.ts`. Always on. Its display name is "Tutor". It replaced the old Tutor Chat and the Explainer's chat; its id was kept so old conversations open.
- **Purpose (card text):** "Teaches one topic over many turns, explains anything, and quizzes you."
- **Reached at:** `/chat/agents?agent=builtin-explainer`. The "Explain this" link from Today uses this agent (`features/path/today/lib/links.ts`).
- **Tools:** `show_quiz`, `show_table`, `show_steps`; reading tools (`reading_list_documents`, `reading_search`, `reading_read_pages`, `reading_list_marks`); `study_roadmaps_list` and `study_roadmap_get`; `memory_sets_due` and `memory_set_get`. It cannot change anything.
- **Settings (per chat):** "Topic", "Your level", "Explain it for", "Your background and goals".
- **Other:** memory on; maths on; uses the active skill; shows key concepts under each reply, which costs one more model call per reply.
- **Follow-ups:** "Simpler", "Example", "Explain back", "Quiz me".

### Explainer

- **Id:** `builtin-explain`. Source: `prebuilt/agents/learning/explain.ts`. **Replaced by Tutor** (`builtin-explainer`), so it is never on.
- **Purpose (card text):** "Explains any topic clearly, at the level you choose, with a worked example."
- **Tools:** `show_table`, `show_steps`. Memory on. Maths on. Uses the active skill.
- **Settings:** "Topic", "Your level".

### Feynman

- **Id:** `builtin-feynman`. Source: `prebuilt/agents/learning/explain.ts`. **Replaced by Tutor** (`builtin-explainer`), so it is never on.
- **Purpose (card text):** "Simplifies a hard idea with metaphors until a child could follow it."
- **Tools:** `show_steps`, `show_table`. Memory on.
- **Settings:** "Explain it for", "Topic". Ends by asking the learner to explain it back.

### Socratic

- **Id:** `builtin-socratic`. Source: `prebuilt/agents/learning/explain.ts`.
- **Purpose (card text):** "Guides you to the crux with questions and hints. It does not give the answer."
- **Reached at:** `/chat/agents?agent=builtin-socratic`.
- **Behaviour:** asks one question at a time and gives only small hints. With the canvas on, it keeps a running document titled "What you have worked out".
- **Tools:** none. Canvas on. Memory on. Maths on. Uses the active skill.
- **Settings:** "Topic", "Context or material (optional)".

### Conceptual Bridge

- **Id:** `builtin-bridge`. Source: `prebuilt/agents/learning/explain.ts`.
- **Purpose (card text):** "Connects two unrelated concepts through a deep structural analogy."
- **Behaviour:** writes five parts: a structural analogy, a bridging story, where the analogy breaks, an insight question, and a transfer score from 1 to 5. With the canvas on, the bridge goes in the canvas.
- **Tools:** none. Canvas on. Memory off.
- **Settings:** "Concept A", "Concept B".

### Study Planner

- **Id:** `builtin-study-planner`. Source: `prebuilt/agents/learning/planner.ts`.
- **Purpose (card text):** "Builds roadmaps and tasks, and tells you what to do now."
- **Reached at:** `/chat/agents?agent=builtin-study-planner`. Its data is the Learn pages for roadmaps, tasks and "What To Do Now".
- **Tools:** reads `study_roadmaps_list`, `study_roadmap_get`, `study_tasks_list`, `study_now_get`; writes (with approval) `study_roadmap_create`, `study_roadmap_set_done`, `study_tasks_add`, `study_tasks_set_done`, `study_now_save`; card `show_steps`.
- **Note:** when no skill is chosen it says "Choose a master subject first from the Learn page." (`learning/shared.ts`).

### Skill Coach

- **Id:** `builtin-skill-coach` in the registry (`learning/coach.ts`). Each skill also gets its own coach, with an id made from the skill and a name set by the user or made from the skill's name (`skill-coach.ts`, `lib/coach-id.ts`). Per-skill coaches start off.
- **Purpose (card text):** "Coaches you through skill trees, milestones and your 1% paths."
- **Per-skill coach description:** "Your personal coach for" the skill name, then "Remembers you, plans practice and follows your progress."
- **Tools:** skill trees (`skills_trees_list`, `skills_tree_get`, `skills_tree_create`, `skills_tree_set_done`); milestones (`skills_milestones_list`, `skills_milestones_add`, `skills_milestone_set_status`, `skills_milestone_add_evidence`); 1% paths (`skills_one_percent_list`, `skills_one_percent_get`). The per-skill coach also has the goal and activity tools (`coach_goal_status`, `coach_goal_update`, `coach_activity`) and task tools for the skill (`coach_tasks_list`, `coach_task_add`).
- **Behaviour:** asks at most three short questions in a first chat, then saves answers to memory. It does not mark anything done until the user says what they did.

### Memory Coach

- **Id:** `builtin-memory-coach`. Source: `prebuilt/agents/learning/memory.ts`.
- **Purpose (card text):** "Quizzes you on what is due and saves new questions and mnemonics."
- **Reached at:** `/chat/agents?agent=builtin-memory-coach`.
- **Tools:** reads `memory_sets_due`, `memory_set_get`, `memory_questions_list`; writes (with approval) `memory_set_grade`, `memory_set_save`, `memory_questions_add`, `memory_question_record`.
- **Behaviour:** asks one item at a time and never shows an answer before the learner tries. Memory on.

### Topic Scout

- **Id:** `builtin-topic-scout`. Source: `prebuilt/agents/learning/scout.ts`.
- **Purpose (card text):** "Finds what to learn next: new topics, a topic of the day, 80/20 lists."
- **Reached at:** `/chat/agents?agent=builtin-topic-scout`.
- **Tools:** reads `topics_saved_list`, `topics_daily_list`, `topics_pareto_list`, `topics_learned`; writes (with approval) `topics_save`, `topics_set_done`, `topics_daily_save`, `topics_pareto_save`.
- **Behaviour:** checks what is already saved before suggesting, and saves only the topics the user picks. Shares in an 80/20 list are rough estimates, and the agent says so.

### Project Mentor

- **Id:** `builtin-project-mentor`. Source: `prebuilt/agents/learning/projects.ts`.
- **Purpose (card text):** "Suggests practice projects, helps you plan them, and tracks progress."
- **Reached at:** `/chat/agents?agent=builtin-project-mentor`. Its data is the Work and money project page (`/work/projects`).
- **Tools:** reads `projects_list`, `projects_get`; writes (with approval) `projects_save`, `projects_update`, `projects_comment`.
- **Behaviour:** suggests up to five project ideas with goal, key concepts, deliverables, hours and a stretch goal. It skips titles already saved.

### Researcher

- **Id:** `builtin-researcher`. Source: `prebuilt/agents/explore.ts`, tools in `explore/researcher-tools.ts`.
- **Purpose (card text):** "Searches the web, news, arXiv and your saved feeds, and cites its sources."
- **Reached at:** `/chat/agents?agent=builtin-researcher`.
- **Tools (all reads):** `web_search`, `research_news`, `arxiv_search`, `arxiv_read_paper`, `rss_list_feeds`, `rss_latest_items`.
- **Behaviour:** cites each claim with a link, but only links URLs a tool returned. It says when evidence is thin or a tool failed. Web results are snippets, not full pages. Memory on.

### Reading Companion

- **Id:** `builtin-reading-companion`. Source: `prebuilt/agents/explore.ts`, tools in `explore/reading-tools.ts`.
- **Purpose (card text):** "Answers from your PDFs and highlights, with page numbers."
- **Reached at:** `/chat/agents?agent=builtin-reading-companion`. Its data is the Margin Reader's documents and highlights.
- **Tools (all reads):** `reading_list_documents`, `reading_search`, `reading_read_pages`, `reading_list_marks`.
- **Behaviour:** cites pages like `[p. 12]`. Scanned pages with no text are reported, not guessed. Memory on.

---

## Productivity

These four agents read and write the user's tasks, habits, notes and growth data. Every write needs approval. The rules text says "You cannot delete anything; point the user to the app page for that."

### Task Manager

- **Id:** `builtin-task-manager`. Source: `prebuilt/agents/productivity.ts`, tools in `productivity/tasks.ts`.
- **Purpose (card text):** "See what is due, add and reschedule tasks, and manage reminders."
- **Reached at:** `/chat/agents?agent=builtin-task-manager`.
- **Tools:** reads `tasks_list`, `reminders_list`; writes (with approval) `tasks_add`, `tasks_update`, `tasks_complete`, `reminders_add`, `reminders_update`.
- **Behaviour:** "A one-off thing to do is a task; something that repeats through the day is a reminder." Memory on.

### Habit and Routine Coach

- **Id:** `builtin-habit-coach`. Source: `prebuilt/agents/productivity.ts`, tools in `productivity/habits.ts`.
- **Purpose (card text):** "Check in on habits, counters and promises, and log progress."
- **Reached at:** `/chat/agents?agent=builtin-habit-coach`.
- **Tools:** reads `habits_list`, `counters_list`, `promises_list`; writes (with approval) `habits_log`, `habits_add`, `counters_log`, `counters_add`, `promises_add`, `promises_complete`.
- **Behaviour:** logs only what the user says they did. Memory on.

### Growth Coach

- **Id:** `builtin-growth-coach`. Source: `prebuilt/agents/productivity.ts`, tools in `productivity/growth.ts`.
- **Purpose (card text):** "Daily briefing, weekly review and practice logging."
- **Reached at:** `/chat/agents?agent=builtin-growth-coach`.
- **Tools:** reads `growth_briefing`, `growth_reviews`, `practice_recent`; writes (with approval) `growth_save_review`, `practice_log_session`.
- **Behaviour:** a briefing picks at most three next steps. A weekly review asks what went well, what got in the way and one change, one question at a time. A null value means unknown, not zero. Memory on.

### Notes Assistant

- **Id:** `builtin-notes-assistant`. Source: `prebuilt/agents/productivity.ts`, tools in `productivity/notes.ts`.
- **Purpose (card text):** "Find, read, write and add to your notes."
- **Reached at:** `/chat/agents?agent=builtin-notes-assistant`.
- **Tools:** reads `notes_list`, `notes_search`, `notes_read`; writes (with approval) `notes_create`, `notes_append`. It uses the Notes app's own files in the user's notes folder, and includes old "Brain Dump" notes.
- **Behaviour:** searches before answering, and names the note it used. Memory is on by default (the definition does not set it).

---

## Practice and language

### Interview Coach

- **Id:** `builtin-interview-coach`. Source: `prebuilt/agents/explore.ts`, tools in `explore/practice-tools.ts`.
- **Purpose (card text):** "Runs mock interviews and builds on your past results."
- **Reached at:** `/chat/agents?agent=builtin-interview-coach`. The scored practice that is saved is at `/work/interview`.
- **Tools (reads):** `interview_list_profiles`, `interview_read_history`.
- **Behaviour:** asks one question at a time, then gives up to three strengths, up to three gaps, a better version and a score out of 10. This chat does not save scores. Memory on.

### Sparring Partner

- **Id:** `builtin-sparring-partner`. Source: `prebuilt/agents/explore.ts`.
- **Purpose (card text):** "Practise debates, negotiations and hard conversations."
- **Reached at:** `/chat/agents?agent=builtin-sparring-partner`. Scored practice is at `/communicate/debate` and `/communicate/negotiation`.
- **Tools:** none. It plays a role and does not write the user's lines. Says "stop" or "review" to leave the role.

### Quiz Master

- **Id:** `builtin-quiz-master`. Source: `prebuilt/agents/explore.ts`.
- **Purpose (card text):** "Quizzes you with MCQs, theory questions, puzzles and riddles."
- **Reached at:** `/chat/agents?agent=builtin-quiz-master`. Saved practice is at `/test-yourself/mcq`, `/test-yourself/theoretical`, `/think/puzzle` and `/think/riddle`.
- **Tools:** card `show_quiz` only. The card reveals the answer after the user chooses.
- **Behaviour:** asks one question, then waits. Keeps a running score.

### Language Tutor

- **Id:** `builtin-language-tutor`. Source: `prebuilt/agents/explore.ts`, tools in `explore/practice-tools.ts`.
- **Purpose (card text):** "Lessons, stories, translation, idioms and roleplay in the language you are learning."
- **Reached at:** `/chat/agents?agent=builtin-language-tutor`. Old addresses `/linguistic/lesson` and `/linguistic/story` redirect here.
- **Tools:** reads `language_get_pair`, `language_saved_words`; card `show_quiz`.
- **Form fields:** "Topic for today (optional)", "Your level" (A1 to C2, default A2), "Story setting (for a story)".
- **Follow-up:** "Story". Memory on.
- **Behaviour:** if no language pair is chosen, it asks and points to `/linguistic/language-profiles`.

### Language Helper

- **Id:** `builtin-language-helper`. Source: `prebuilt/agents/explore.ts`, tools in `explore/practice-tools.ts`.
- **Purpose (card text):** "Translates text, helps you reply to a message, and says things politely for each person."
- **Reached at:** `/chat/agents?agent=builtin-language-helper`. Old addresses `/linguistic/translator`, `/linguistic/reply` and `/linguistic/politeness` redirect here.
- **Tools (reads):** `language_get_pair`, `language_saved_words`.
- **Form fields:** "What do you need?" (Translate a text, Reply to a message, Say it politely), "Text, message or sentence" (required), "Tone, situation or what you want to say".
- **Behaviour:** if a message looks like a scam or asks for money, passwords or ID, it warns clearly. Canvas on. Memory off. Untraced.

### Language Explorer

- **Id:** `builtin-language-explorer`. Source: `prebuilt/agents/explore.ts`, tools in `explore/practice-tools.ts`.
- **Purpose (card text):** "Culture guides, word families, poems from a word, and idioms with a dialogue, in the language you are learning."
- **Reached at:** `/chat/agents?agent=builtin-language-explorer`. Old addresses `/linguistic/culture`, `/linguistic/word-family`, `/linguistic/poet-engine` and `/linguistic/idioms` redirect here.
- **Tools (reads):** `language_get_pair`, `language_saved_words`.
- **Form fields:** "What do you need?" (Culture guide, Word family, Poem from a word, Idiom), "Place, occasion, word or theme" (required), "Style, mood or your own request (optional)".
- **Behaviour:** a culture guide avoids stereotypes and says when a custom is disputed. An idiom is never invented. Memory on by default.

### Story Time

- **Id:** `builtin-story-time`. Source: `prebuilt/agents/explore.ts`. **Replaced by Language Tutor** (`builtin-language-tutor`), so it is never on.
- **Purpose (card text):** "A short story at your level, using the words you saved, with a quiz."
- **Tools:** `language_get_pair`, `language_saved_words`, card `show_quiz`. Memory off.
- **Form field:** "Where is the story set?"

---

## Writing and prompts

### Writing Assistant

- **Id:** `builtin-writing-assistant`. Source: `prebuilt/agents/explore.ts`. **Replaced by Writer** (`builtin-writer`), so it is never on.
- **Purpose (card text):** "Polishes messages, rewrites text, drafts posts and suggests names."
- **Tools:** none. No canvas.
- **Form fields:** "Message or text to refine", "Tone", "Who receives it", "What should it achieve?".

### Prompt Engineer

- **Id:** `builtin-prompt-engineer`. Source: `prebuilt/agents/explore.ts`.
- **Purpose (card text):** "Writes and improves prompts for AI models."
- **Reached at:** `/chat/agents?agent=builtin-prompt-engineer`. Old addresses `/tools/prompt-generator` and `/tools/prompt-refiner` redirect here.
- **Tools:** none. Canvas on.
- **Form fields:** "What do you need?" (Write a new prompt, Improve my prompt), "What should the AI do?", "Background and audience", "Dos and don'ts", "Prompts or writing to copy the style of", "Your rough prompt (for Improve my prompt)".
- **Behaviour:** asks at most three questions. Suggests two or three test inputs. Does not claim a prompt is tested.

### Writer

- **Id:** `builtin-writer`. Source: `prebuilt/agents/writing.ts`.
- **Purpose (card text):** "Drafts, rewrites and reshapes text in a canvas beside the chat."
- **Reached at:** `/chat/agents?agent=builtin-writer`. Old addresses `/tools/message-refiner` and `/linguistic/rewriter` redirect here.
- **Tools:** none. Canvas on. Memory off. Untraced.
- **Form fields:** "Text to rewrite", "What should change?" (Improve the wording, Fix errors only, Shorten, Simplify, Expand), "Tone", "Audience", "What should it achieve?", "Other instructions".
- **Setting:** "Persona and rules (optional)".
- **Follow-ups:** "Fix grammar", "Shorter", "More formal", "Bullet points", "To table".

### Social Posts

- **Id:** `builtin-social-posts`. Source: `prebuilt/agents/writing.ts`.
- **Purpose (card text):** "Turns one idea into ready-to-paste posts that fit the platform and sound like you."
- **Reached at:** `/chat/agents?agent=builtin-social-posts`. Old address `/tools/social-posts` redirects here.
- **Tools:** card `show_posts`. Memory off. Untraced.
- **Form fields:** "What is the post about?" (required), "Platform" (LinkedIn by default, or another), "Your voice", "Number of posts".
- **Follow-ups:** "Shorter", "Stronger hooks", "More drafts".

### Creative Assets

- **Id:** `builtin-creative-assets`. Source: `prebuilt/agents/writing.ts`.
- **Purpose (card text):** "Suggests names, titles, hashtags and marketing lines, each with why it works."
- **Reached at:** `/chat/agents?agent=builtin-creative-assets`. Old address `/tools/creative-assets` redirects here.
- **Tools:** card `show_ideas`. Memory off. Untraced.
- **Form fields:** "What do you need?" (Product Names, Product Titles, Hashtags, SEO Titles, Slogans, Taglines, Email Subject Lines, Random), "What are you naming or promoting?" (required), "Audience and tone", "Number of suggestions", "Examples you like".
- **Behaviour:** says that names and domains need checking before use.

---

## Replaced by an agent

### Motivation and Reflection

- **Route:** `/personal/motivation`, with sub-pages `/personal/motivation/quote` and `/personal/motivation/reflect` (`app/(authenticated)/personal/motivation/`).
- **Replaced by:** Mindset Coach (`builtin-mindset-coach`). `REPLACED_BY_AGENT` in `features/skill-workspace/lib/catalog.ts` maps all three routes to it.
- **Behaviour:** while the Mindset Coach agent is on, the app is hidden from the board and its saved entries lead to the agent. The code that hides it is `withReplacements` in the same file. The folded routes are also listed in `features/navigation/lib/app-categories.ts`.
- **Access:** the app is a signed-in page (the `(authenticated)` group).

---

## Open questions

- **Admin on/off setting:** no admin setting that switches prebuilt agents on or off was found. On/off is per user (the Prebuilt agents page) and per skill (the By skill board). The name of any admin setting is unknown. The admin-only rule is "Only administrators can change agents.", in `lib/admin.ts`.
- **Catalogue mismatch:** `docs/APP_CATALOGUE.md` lists Explainer, Feynman, Story Time and Writing Assistant as live agents. The code (`lib/replaced-agents.ts`) marks them as replaced, so they are never on. The catalogue has not been edited, as requested.
- **Display names:** the catalogue's "Tutor" is the code id `builtin-explainer`. The catalogue's "Explainer" is `builtin-explain`, which is replaced. The ids are right in this file; the two names are easy to confuse.
- **Memory default:** `prebuilt/types.ts` says memory is on by default. Definitions that do not set `memory` (for example Assistant, Sparring Partner, Quiz Master, Skill Coach) are therefore on. This is checked by reading only.
- **Checked by reading only:** the on/off logic, the replacement rules and the access checks were read in code. They were not run. Not checked: the approval screen for write tools, the model's replies, the layout at phone widths, what the trace store records in practice, and what a user sees when a model call fails.
- **Per-skill coach names:** the name of a per-skill coach comes from settings or from the skill name (`lib/coach-id.ts`, `lib/coach-settings.ts`). The exact rules were read but not tested.

## Index

- Architecture and AI calls: `../../webui/architecture.md`
- Agent definitions: `webui/src/features/agent-builder/prebuilt/registry.ts` and `prebuilt/agents/`
- Agent access and on/off: `webui/src/features/agent-builder/lib/prebuilt-store.ts`, `webui/src/app/api/agent-builder/chat/route.ts`
