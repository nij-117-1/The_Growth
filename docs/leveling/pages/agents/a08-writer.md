# A08 Writer
Status: proposed merge A08 (Good, check canvas and cards; not approved)
## Purpose
Write or improve text: drafts, posts, names and prompts.
## Agents inside
- Writer (`builtin-writer`): drafts and rewrites in the canvas; persona setting and follow-ups.
- Social Posts (`builtin-social-posts`): post drafts as cards.
- Creative Assets (`builtin-creative-assets`): names, titles, hashtags, lines as cards.
- Prompt Engineer (`builtin-prompt-engineer`): writes and improves prompts in the canvas.
- Merged: one Writer with a job choice (suggested, not decided).
- Replaced and read-only: Writing Assistant (`builtin-writing-assistant`), pointing to Writer.
## Tools
- Canvas (Writer, Prompt Engineer by default): `canvas_read`, `canvas_search` (read), `canvas_edit`, `canvas_write` (write, no approval, versioned).
- `show_posts` (Social Posts), `show_ideas` (Creative Assets): display cards, no approval.
- None is logged.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts off for all four; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Old tool addresses redirect here (message-refiner, rewriter to Writer; social-posts; creative-assets; prompt-generator and prompt-refiner).
- Starter packs creative, communication, career include Writer.
- Start forms pass the text, tone, audience, platform, count and similar fields.
- Links to: none. Reads: the form and chat. Writes: chats and canvas.
## XP and log
Talking gives no XP. Opening the agent gives no XP. No judged exercise. Writing help is a tool, not training.
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today.
## Design
A job choice (Rewrite, Posts, Ideas, Prompt) that shows the matching form, canvas or cards (suggested, not decided).
## If the merge is rejected
Four agents stay as today.
## Build
S12 (redirect addresses), S12A only if approved.
## Done when
- Canvas and both card types still work after a merge.
- Every redirect and old `?agent=` link reaches the right job.
- All chats stay untraced where they are today (Writer, Social Posts, Creative Assets).
## Discussion points
- Prompt Engineer is traced today; the other three are not. Proposal: merged agent is untraced. Other option: keep Prompt Engineer separate.
## Decisions
