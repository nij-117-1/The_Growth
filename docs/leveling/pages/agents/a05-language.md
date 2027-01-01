# A05 Language
Status: proposed merge A05 (Good; not approved)
## Purpose
One helper for the language being learned.
## Agents inside
- Language Tutor (`builtin-language-tutor`): lessons, stories with quiz, translation, idioms, roleplay.
- Language Helper (`builtin-language-helper`): translate, reply to a message, say it politely. Canvas, untraced.
- Language Explorer (`builtin-language-explorer`): culture guide, word family, poem from a word, idiom with dialogue.
- Merged: one Language agent with a mode choice (suggested id `builtin-language-tutor`, not decided).
- Replaced and read-only: Story Time (`builtin-story-time`), pointing to Language Tutor.
## Tools
- `language_get_pair`, `language_saved_words`: read, no approval, not logged. All three have both.
- `show_quiz` (Tutor): display card, not logged.
- Helper canvas: `canvas_read`, `canvas_search` (read), `canvas_edit`, `canvas_write` (write, no approval), not logged.
Every prebuilt agent also gets, by the person's switches: memory tools `md_read` (read), `md_edit`, `md_add` (write, no approval), `memory_search` (read, memory on), `dashboard_post`, `dashboard_resolve` (write, no approval, dashboard on). Memory starts on for Tutor, off for Helper and Explorer; profile and dashboard start on. Memory changes show in the chat and can be undone. None logs to the activity log.
## Connections
- Comes from: the agent list in Chat (`/chat/agents?agent=<id>`) and `/agent-builder/prebuilt`.
- Old linguistic addresses redirect here (lesson, story to Tutor; translator, reply, politeness to Helper; word-family, poet-engine, culture, idioms to Explorer).
- Start forms pass: topic, level, setting (Tutor); mode, text, detail (Helper, Explorer).
- Links to: `/linguistic/language-profiles`, `/linguistic/idioms`, `/linguistic/roleplay`. Note `/linguistic/idioms` itself redirects to Explorer.
- Reads: language profile and My Words. Writes: chats, memory, canvas. Does not add words.
## XP and log
Talking gives no XP. Opening the agent gives no XP.
- S11A: a finished Language Tutor exercise is judged and logged once per chat and day. Helper and Explorer give no XP.
- Suggested area Language, key `chat:<sessionId>:<day>` (suggested, not decided).
## Skill and subskill
No switch and no Practice/Test: Chat follows the active skill. Chats and memory are kept per skill. No subskill is passed today.
## Design
A mode choice on the start form. Canvas stays for Helper jobs. Finish panel only after an ended exercise.
## If the merge is rejected
Three agents stay. Language Tutor still gets the judged exercise.
## Build
S11A, S12 (update the redirect addresses), S12A only if approved.
## Done when
- Every redirect and `?agent=` link reaches a working agent with the right form.
- Helper stays untraced, including after a merge.
- Tutor memory and old chats are kept.
## Discussion points
- Helper is untraced because it handles private messages. Proposal: merged agent is untraced in all modes. Other option: keep Helper separate.
- One form with many modes may be heavy. Other option: starters in place of a mode field.
## Decisions
