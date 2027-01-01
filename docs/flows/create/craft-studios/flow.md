# Craft Studios: flow

## Steps

1. **Open the index.** The person opens `/create/studio` and sees the "Any other field" box and the nine studio cards, each with today's drill as "Try today".
2. **Choose a studio** (or type a field). Choosing a studio card opens `/create/studio/<slug>`. Typing a field and pressing "Show my tools" opens `/create/studio/any`.
3. **On the studio page**, the person either starts today's drill (or, for Music, works through today's three steps), opens one of the studio's tools or exercises, or opens one of the five common tools.
4. **Return** with "← All studios" to the index.

**Branches**

- Unknown studio address → the not-found page.
- Music → the page shows "Today, about 10 minutes" with three steps instead of the single drill, and does not show the drill card.
- Any-field studio (`/create/studio/any`) → the page shows the field box (to change the field) and the five tools under "Five tools for your field".
- Field box empty on the index and "Show my tools" pressed → "Type a field first, for example “pottery”."
- Results read fails on the Music page → the steps show without the counts in their detail text. The drills and links still work.

## Page: Craft Studios index

**Identity**

- Route: `/create/studio`.
- Source: `webui/src/app/(authenticated)/create/studio/page.tsx` (server page); `webui/src/features/gym/studio/components/FieldForm.tsx` (client); `webui/src/features/gym/studio/components/ToolCards.tsx`.
- Route group `(authenticated)` removed from the URL.
- Page title: blank in the heading (the title is in the header text); metadata title "Studio | Mind Gym".

**Purpose**

Let the person choose a craft to practise, with a task for today shown before they choose.

**Layout regions**

1. Header: the title "Craft Studios" and one line of text.
2. "Any other field" box: a plain card with the field form.
3. "Studios" section: the nine cards in a grid.

**On-screen text**

Source: `webui/src/app/(authenticated)/create/studio/page.tsx`; `webui/src/features/gym/studio/components/FieldForm.tsx`; `webui/src/features/gym/studio/components/ToolCards.tsx`; `webui/src/features/gym/studio/studios.ts`.

- Header title: "Craft Studios".
- Header text: "Pick what you want to practise. Each studio gives you a task for today and the tools for it."
- Field box (region 2):
  - Label: "Practising something else? Type any field".
  - Placeholder: "e.g. pottery, chess, teaching".
  - Button: "Show my tools".
  - Error: "Type a field first, for example “pottery”.".
- Studios section (region 3):
  - Heading: "Studios".
  - Each card: the studio name, its one-line blurb, and (when there is a drill) "Try today" with the drill text.
  - Cards, in order, with blurbs:
    - "Drawing and art": "Shapes, perspective, colour, figures and style."
    - "Music": "Ear, rhythm, melody, songs and practice."
    - "Writing": "Stories, characters, poems and dialogue."
    - "Design": "Layout, type, critique and redesigns."
    - "Photo and film": "Composition, shots, visual stories and editing."
    - "Performance": "Acting, improv, dance and stage presence."
    - "Making": "Cooking, crafts, fashion and woodwork."
    - "Business and innovation": "Find problems, test ideas, practise pitches."
    - "Science and technology": "Hypotheses, experiments and inventions."

**States**

- **Empty:** not applicable. The nine cards are always there.
- **Loading:** the page is rendered on the server; no loading state of its own.
- **Error:** the field box shows its error only when the field is empty and the button is pressed.
- **Success:** pressing "Show my tools" with a field opens the any-field page.

**Actions**

- Studio card: opens `/create/studio/<slug>`.
- Field box, "Show my tools": opens `/create/studio/any`. Needs a non-blank field. The field is kept in the browser as it is typed, up to 80 characters.

## Page: Studio (one per studio)

**Identity**

- Route: `/create/studio/<studio>`, with `<studio>` one of `art`, `music`, `writing`, `design`, `photo`, `performance`, `making`, `business`, `science`, `any`.
- Source: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx` (server page). Components: `webui/src/features/gym/studio/components/StartToday.tsx`, `TodayMusic.tsx`, `ToolCards.tsx`, `FieldForm.tsx`.
- Route group `(authenticated)` removed from the URL.
- Unknown `<studio>` → the not-found page.

**Purpose**

Give the person one main action for today and the full set of tools for one craft.

**Layout regions**

1. Header: the studio name (or "Your field") and one line of text.
2. Back link: "← All studios".
3. For "any" only: the field box.
4. Main column: today's drill card (or the Music steps), then the studio's own tools.
5. Side column (from the `lg` breakpoint, about 64 rem; stacked below on smaller screens): the five common tools, then the related tools.

**On-screen text**

Source: `webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`; `webui/src/features/gym/studio/components/StartToday.tsx`; `webui/src/features/gym/studio/components/ToolCards.tsx`; `webui/src/features/gym/studio/components/TodayMusic.tsx`.

- Header title: the studio name (for example "Drawing and art"), or "Your field" for the any page.
- Header text: "Pick one tool to start. AI-made tasks and feedback can be wrong. What you write or upload goes to an AI model."
- Back link: "← All studios".
- Field box on the any page (no "Show my tools" button here): label "Your field"; placeholder "e.g. pottery, chess, teaching".
- Today's drill card (non-Music):
  - Heading: "Today's drill, about N minutes" (N is 10).
  - The drill text (one of the studio's five drills; the same one all day).
  - Source line: "From <studio name>. AI feedback on what you write can be wrong." (for the any page, "From your field.").
  - Button: "Start today's drill".
- Music steps card (Music only):
  - Heading: "Today, about 10 minutes".
  - Week line: "Week N: <title>", with a "✓" when done and the current week in bold. Four weeks: "Higher, lower and a steady beat", "Two sounds you will use a lot", "Three intervals", "Six intervals and a whole song".
  - Three steps, each with a title and detail and an "Open" link:
    - "Ear": "<ear label>: N of M answers" (links to the Ear trainer).
    - "Rhythm": "<rhythm level>: N of M rounds" (links to the Rhythm trainer).
    - "Sing or play": the week's play instruction (links to Record and listen). It also has the button "I did it" while not done.
- Studio tools heading: "<studio name> tools". This section is shown only when the studio has tools of its own; the any page has none, so the heading does not appear there. Each tool is a card with its title, its blurb, and "about N min" when the exercise has a length. Items are the studio's browser tools and its studio exercises.
- Side column:
  - Heading: "Also for any craft" (the any page: "Five tools for your field"). Each row shows a common tool title, its blurb, and "about N min".
  - Heading: "Elsewhere in the app" (only for studios that have related tools).
- The common tool rows use the plain titles "Learn a technique", "Daily drill", "Study a master", "Make a project", and "Get feedback". The exercise screen each row opens adds the studio name to its title (for example "Daily drill: Music"), set in `webui/src/features/gym/studio/exercises.ts`.
- Common tool blurbs: "Try one technique step by step and say how it went.", "A short repeat-practice to do today.", "Look closely at great work and borrow one idea.", "Plan and make something small and finished.", "Share your own work and get one thing to improve.".

**States**

- **Empty:** a studio with no tools of its own still shows the common tools and any related links. The any page shows the field box first.
- **Loading:** server-rendered; no loading state of its own. The Music "I did it" button shows no pending label (not confirmed).
- **Error:** the Music results read failure is logged on the server; the steps still show. The save error for "I did it" is not shown on the page (the action returns a flag; the handling was not traced).
- **Success:** after "I did it", the step is marked done on the next load.

**Actions**

- "← All studios": back to `/create/studio`.
- "Start today's drill": opens `/gym/x/studio-<slug>-drill` (the daily drill exercise).
- Each studio tool card: opens its page (for example `/create/studio/colour-trainer`) or its exercise (`/gym/x/studio-<slug>-<name>`).
- Each common tool row: opens `/gym/x/studio-<slug>-<key>`.
- Related link: opens the linked page.
- Music "Open" links: open the Ear trainer, Rhythm trainer, or Record and listen page with the week's settings in the address.
- Music "I did it": saves one result for "Sing or play" (activity "record", 0 of 0). No confirmation. Only shown while the step is not done.
- Any-field box: the field is kept as typed. The exercise screens read it.

**Data on this page**

See [data.md](data.md).

## Open questions

- Whether the "I did it" result shows on the Practice Log page is not confirmed (see [architecture.md](architecture.md)).
- The failure message for "I did it" was not traced.
- The daily-drill day is the server's calendar day. Whether that matches the learner's local day was not checked.
- Layout at phone and tablet widths was read from class names, not rendered.
