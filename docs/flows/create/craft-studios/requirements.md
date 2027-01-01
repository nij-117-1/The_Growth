# Craft Studios: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **CRAFT-STUDIOS-FR-01: Nine studios and an any-field page.** Status: Built.
  - Acceptance: the index shows nine studio cards (Drawing and art, Music, Writing, Design, Photo and film, Performance, Making, Business and innovation, Science and technology); each opens `/create/studio/<slug>`; the any-field box opens `/create/studio/any`.
  - Source: `webui/src/app/(authenticated)/create/studio/page.tsx`; `webui/src/features/gym/studio/studios.ts`.

- **CRAFT-STUDIOS-FR-02: Unknown studio shows not-found.** Status: Built.
  - Acceptance: `/create/studio/<anything else>` shows the not-found page.
  - Source: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx` (`notFound()`).

- **CRAFT-STUDIOS-FR-03: One drill per studio for today.** Status: Built.
  - Acceptance: each studio card and studio page shows the same one of its five drills for the day; it changes on the next calendar day; the "Start today's drill" button opens `/gym/x/studio-<slug>-drill`.
  - Source: `webui/src/features/gym/studio/lib/daily-drill.ts`; `webui/src/features/gym/studio/components/StartToday.tsx`.

- **CRAFT-STUDIOS-FR-04: Any-field name.** Status: Built.
  - Acceptance: the field box refuses an empty name when "Show my tools" is pressed ("Type a field first, for example “pottery”."); the name is remembered in the browser up to 80 characters.
  - Source: `webui/src/features/gym/studio/components/FieldForm.tsx`; `webui/src/features/gym/types.ts` (`LIMITS.field`).

- **CRAFT-STUDIOS-FR-05: Studio tools list.** Status: Built.
  - Acceptance: each studio page lists its own tools (Drawing and art: Colour trainer and Figure drawing timer; Music: Ear trainer, Rhythm trainer, Metronome, Chord and tune player, Record and listen) and its studio exercises; the any page lists none of its own.
  - Source: `webui/src/features/gym/studio/studios.ts` (`BROWSER_TOOLS`); `webui/src/features/gym/studio/exercises.ts`; `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`.

- **CRAFT-STUDIOS-FR-06: Five common tools for each studio.** Status: Built.
  - Acceptance: each studio page (including the any page) lists five common tools: Learn a technique (about 15 min), Daily drill (about 10 min), Study a master (about 15 min), Make a project (about 30 min), Get feedback (about 5 min).
  - Source: `webui/src/features/gym/studio/exercises.ts` (`COMMON_TOOLS`).

- **CRAFT-STUDIOS-FR-07: Related tools.** Status: Built.
  - Acceptance: Drawing and art, Photo and film, and Music show their related links under "Elsewhere in the app"; the any page and Performance, Writing, Design, Making, Business and Science show none.
  - Source: `webui/src/features/gym/studio/studios.ts` (`RELATED_TOOLS`).

- **CRAFT-STUDIOS-FR-08: Music today's steps.** Status: Built.
  - Acceptance: the Music page shows "Today, about 10 minutes" with three steps (Ear, Rhythm, Sing or play), each linked, with the week's title; the steps are marked done from today's results.
  - Source: `webui/src/features/gym/studio/lib/ladder.ts`; `webui/src/features/gym/studio/components/TodayMusic.tsx`.

- **CRAFT-STUDIOS-FR-09: Mark "Sing or play" done.** Status: Built.
  - Acceptance: "I did it" records one studio result for today with activity "record" and zero counts, and the step shows done after the page refreshes.
  - Source: `webui/src/features/gym/studio/components/TodayMusic.tsx`; `webui/src/features/gym/studio/actions.ts` (`logStudioAction`).

- **CRAFT-STUDIOS-FR-10: Music results read.** Status: Partial.
  - Acceptance: when the results cannot be read, the Music page still shows the steps and links; the counts are not shown. Not confirmed on screen: the detail text shown in that case was not traced.
  - Source: `webui/src/features/gym/studio/data.ts` (returns null on a failed read).

- **CRAFT-STUDIOS-FR-11: Sign-in required.** Status: Built.
  - Acceptance: opening any page here while signed out sends the person to `/login`.
  - Source: `webui/src/app/(authenticated)/layout.tsx`; `webui/src/features/identity/lib/auth-guard.ts`.

- **CRAFT-STUDIOS-FR-12: Back navigation.** Status: Built.
  - Acceptance: the "← All studios" link on each studio page goes to `/create/studio`.
  - Source: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`.

## Non-functional

- **CRAFT-STUDIOS-NFR-01: Touch size.** Status: Built.
  - Acceptance: cards and rows are at least 44 px tall; the back link is 44 px tall on phones.
  - Source: `webui/src/features/gym/studio/components/ToolCards.tsx`; `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`.

- **CRAFT-STUDIOS-NFR-02: No AI on these pages.** Status: Built.
  - Acceptance: neither page calls an AI model; the AI-made tasks appear only in the exercise pages linked from here, and those pages label AI output.
  - Source: `webui/src/app/(authenticated)/create/studio/page.tsx`; `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`.

- **CRAFT-STUDIOS-NFR-03: Server-side date.** Status: Built.
  - Acceptance: the day used for the drill is read on the server, so the page does not change when the browser clock differs.
  - Source: `webui/src/app/(authenticated)/create/studio/page.tsx`; `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx` (comments and `dateKey(new Date())`).

- **CRAFT-STUDIOS-NFR-04: Retention.** Status: Partial.
  - Acceptance: practice entries are capped at 5000 across all kinds, the oldest dropped first. The any-field name stays in the browser until changed. No retention period is set for these entries.
  - Source: `webui/src/features/gym/practice/lib/log.ts` (`LOG_LIMIT`).

- **CRAFT-STUDIOS-NFR-05: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English; no translation layer was found in the files read.
  - Source: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`.
