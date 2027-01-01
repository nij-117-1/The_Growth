# General, tools, utilities

- **Area:** the General apps (search, diagrams, charts, files, speech, feeds, AI-text check), the old Tools and Utilities pages, and the old `/tools/*` addresses. Routes: `/general`, `/general/*`, `/tools`, `/tools/*`, `/utilities`.
- **Common changes:**
  - These apps are outside the game (K03 in `../MERGE_MAP.md`). No Finish panel, XP, quest, rank, Skill switch or Practice/Test switch.
  - No Time beat. `features/time` (S03) must not count `/general/*`.
  - No entry in `features/system/lib/loop.ts` as training apps.
  - The General AI tools send no active skill today, because they use `features/ai/lib/structured.ts`. Live Transcription also passes `masterSubject: null`. Keep it so.
  - Keep `PageHeader` or the page's own heading, the touch sizes in `app/(authenticated)/general/layout.tsx`, stored data, browser drafts and saved sessions.
  - The Quest look (S13) reaches these pages through theme tokens only.
  - A redirect page stays a redirect, so old links and bookmarks keep working.

## /general — General
- Today: a menu hub of the General category apps, with search. It links back to the Overview.
- Code: `app/(authenticated)/general/page.tsx`, `features/menu-hubs/components/CategoryHub.tsx`, `features/navigation/lib/app-categories.ts`.
- Loop: none.
- XP: none. It is a menu.
- Skill: skill switch and subskill no. Practice/Test no.
- Merge: none.
- Change:
  - [ ] Make this the home of the Tools area, titled "Tools", in `features/navigation/` and `config/navigation-areas.ts`.
  - [ ] List the personal tools too (food, money, notes, trip), as `../README.md` says under "The five areas". Link to their current `/personal/*` pages. Move no page.
  - [ ] Update its search entry and description in `features/navigation/lib/`.
- Design: Hub from DESIGN.md. Keep `MenuHub` with search and groups. No XP or badges on cards. Phone one column, desktop grid as today.
- Step: S12.
- Done when: the Tools item in the top bar and phone drawer opens this page, every General app and listed personal tool is found by search, and `category-nav.test.ts` passes.

## /general/ai-detector — AI Detector: no change (a tool that estimates how AI-written a text reads and can rewrite it; the draft stays in the browser)

## /general/charts — Chart.js Generator: no change (a tool that draws a chart in the browser or with AI, with saved sessions and earlier versions)

## /general/diagram — Diagram Generator: no change (a tool that makes Mermaid or Draw.io diagrams, with saved sessions and earlier versions)

## /general/live-transcription — Live Transcription: no change (a tool that records speech, saves the transcript and makes AI notes; it is not practice, so it gives no XP)

## /general/markdown-viewer — Markdown Viewer: no change (a tool to edit and preview Markdown, kept in the browser)

## /general/rss — RSS: redirect to `/general/rss/viewer`, keep.

## /general/rss/manager — RSS Manager: no change (set-up for the feeds, linked to the viewer by `RssTabs`)

## /general/rss/viewer — RSS Reader: no change (reading tool with read and unread marks; reading gives no XP)

## /general/text-to-speech — Text to Speech: no change (a tool that reads text aloud and keeps the last 30 readings)

## /general/vision — Vision Converter: no change (a tool that turns an image into Markdown and keeps the last result)

## /general/web-search — Web Search: no change (a tool that returns links and keeps no search history; it is not part of the Sources group G23)

## /tools — Tools (old hub)
- Today: a menu hub of the food apps and Trip checklist. Its text still points to "Utilities".
- Code: `app/(authenticated)/tools/page.tsx`, `features/tools/lib/tools-sections.ts`.
- Loop: none.
- XP: none. It is a menu.
- Skill: skill switch and subskill no. Practice/Test no.
- Merge: none. Part E of `../MERGE_MAP.md` replaces it with the Tools area, only if the owner agrees.
- Change:
  - [ ] If the owner agrees: redirect exactly `/tools` to `/general`. Do not use a wildcard, because `/tools/*` addresses go to other places.
  - [ ] Then update `features/navigation/lib/area-links.ts`, `config/navigation-areas.ts` and the `/tools` row in `features/pages/data/pages.ts`.
  - [ ] If the owner does not agree: keep the page and change "Utilities" in its text to "General".
- Design: Hub from DESIGN.md, then none after the redirect.
- Step: S12.
- Done when: `/tools` reaches the Tools area in one redirect, or shows no mention of "Utilities".

## /tools/chatbot — Chatbot: redirect to `/chat/agents`, keep.

## /tools/counter-countdown — Counter & Countdown: redirect to `/tasks/counters`, keep. If G06 or G07 is approved, follow the counters page to its new address in one redirect.

## /tools/creative-assets — Creative Assets: redirect to the Creative Assets agent in Chat, keep. If A08 is approved, `REPLACED_AGENTS` must take the old agent id to the new one (S12A).

## /tools/habit-tracker — Habit Tracker: redirect to `/tasks/daily-schedule`, keep.

## /tools/message-refiner — Message Refiner: redirect to the Writer agent in Chat, keep.

## /tools/prompt-generator — Prompt Generator: redirect to the Prompt Engineer agent in Chat, keep. Same A08 note as Creative Assets.

## /tools/prompt-refiner — Prompt Refiner: redirect to the Prompt Engineer agent in Chat, keep. Same A08 note as Creative Assets.

## /tools/reminders — Reminders: redirect to `/tasks/reminders`, keep. `features/body/components/BodyHome.tsx` still links to the old address; point it at `/tasks/reminders` when the Body page is edited (W08).

## /tools/social-posts — Social Posts: redirect to the Social Posts agent in Chat, keep. Same A08 note as Creative Assets.

## /tools/tasks — Task Manager: redirect to `/tasks`, keep.

## /utilities — Utilities (old hub)
- Today: a second menu hub for the same General apps, grouped as Visual, Content, Speech, Search and Reading.
- Code: `app/(authenticated)/utilities/page.tsx`, `features/utilities/lib/utilities-sections.ts`.
- Loop: none.
- XP: none. It is a menu.
- Skill: skill switch and subskill no. Practice/Test no.
- Merge: none. Part E of `../MERGE_MAP.md` replaces it, only if the owner agrees.
- Change:
  - [ ] If the owner agrees: redirect exactly `/utilities` to `/general`. The `/utilities/*` redirects in `next.config.ts` stay.
  - [ ] Then update `area-links.ts`, `config/navigation-areas.ts`, `page-descriptions.ts` and `HIDDEN_APPS` in `app-categories.ts`. Keep `utilities-sections.ts` only if something still reads it.
- Design: none after the redirect.
- Step: S12.
- Done when: `/utilities` reaches the Tools area in one redirect and `catalog-stale.test.ts` passes.

## Open questions

- May `/tools` and `/utilities` be retired? Part E needs the owner's yes.
- `../README.md` puts food, money, notes and trip under Tools, but they live under `/personal/*` in the Personal category. Should the Tools page only link to them, as assumed here?
- `../DESIGN.md` allows "Next step" links on tool pages. No step asks for one, for example Live Transcription action items to Tasks. Is one wanted?
