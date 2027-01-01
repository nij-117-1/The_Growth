# Craft Studios: architecture

The studio pages are mostly a menu built from fixed data. The only server work on them is one read of the person's practice results for the Music page, and one write when the person marks the Music "Sing or play" step as done. No AI model is called from these pages.

## The parts

- **Index page** (`webui/src/app/(authenticated)/create/studio/page.tsx`): a server page. It works out today's date on the server (so the page does not depend on the browser's clock), picks today's drill for each studio, and passes the cards down. It includes the any-field form.
- **Studio page** (`webui/src/app/(authenticated)/create/studio/[studio]/page.tsx`): a server page. It finds the studio from the address (or shows the not-found page), reads the Music results only for Music, picks today's drill, builds the lists of the studio's tools and exercises, and renders the page. It includes the any-field form only for the "any" studio.
- **Studio catalogue** (`webui/src/features/gym/studio/studios.ts`): fixed data for the nine studios and the "any" studio: name, blurb, whether a photo makes sense for feedback, and 5 techniques, 5 drills, 5 masters, and 5 projects each. It also lists the browser tools for each studio and the links to related tools elsewhere.
- **Exercise catalogue for studios** (`webui/src/features/gym/studio/exercises.ts`): builds the five common tools for every studio, and the 32 studio exercises, as exercise records. Each record holds the instruction the AI would use and the starter tasks.
- **Daily drill picker** (`webui/src/features/gym/studio/lib/daily-drill.ts`): pure. Picks one drill from the list by the calendar day. The same drill is chosen for everyone on the same day.
- **Cards** (`webui/src/features/gym/studio/components/ToolCards.tsx`): the grid of studio cards (with "Try today") and the list rows used for the common tools and related links.
- **Today's drill panel** (`webui/src/features/gym/studio/components/StartToday.tsx`): the one main action on a studio page.
- **Music steps panel** (`webui/src/features/gym/studio/components/TodayMusic.tsx`): the four-week starter path's three steps for today. Its "I did it" button calls the save action.
- **Music data read** (`webui/src/features/gym/studio/data.ts`): server-only. Reads the person's gym practice entries (`gym.practice`) and keeps the ones of kind "studio", with their day, activity, and counts.
- **Music results save** (`webui/src/features/gym/studio/actions.ts`): server action `logStudioAction`. Saves one result.
- **Any-field form** (`webui/src/features/gym/studio/components/FieldForm.tsx`): client. Stores the field in the browser and, on the index, opens the any-field studio.
- **Shared layout**: the Create layout (`webui/src/app/(authenticated)/create/layout.tsx`).

## Server and browser split

- **Server:** the studio lists and today's drill (both fixed data), the Music results read, the Music save, and the sign-in checks.
- **Browser:** the any-field text box (kept in browser storage), the Music step buttons, and the navigation to tools and exercises.

Why it matters: the day's drill is computed on the server from the server's date, so the page's text matches what the server rendered. The browser only navigates.

## Request paths

```
Open /create/studio
  → index (server) → today's date → picks one drill per studio → renders cards
Open /create/studio/<slug>
  → studio page (server) → finds studio (or not-found)
  → Music only: reads the person's practice results → renders
  → renders today's drill (or the Music steps), the studio's tools, the common tools,
    and the related tools
Type a field (any-field box)
  → browser storage only (no server call)
Music "I did it" (Sing or play)
  → TodayMusic (browser) → logStudioAction (server) → validates sign-in
  → writes a practice result (kind "studio", activity "record", 0 of 0)
  → writes one activity-log entry (key "gym:studio:<random id>") → page refreshes
```

## Connections to other apps

- **Shared exercise runner** (`/gym/x/studio-…`): every drill, common tool, and studio exercise opens here. See [the shared gym doc](../../shared/gym-exercises/README.md).
- **Studio tools** (Colour trainer, Figure drawing timer, Ear trainer, Rhythm trainer, Metronome, Chord and tune player, Record and listen): each has its own folder in this category. The Music steps link to three of them.
- **Visual Feedback** (`/create/visual-feedback`) and **Task of the Day** (`/create/daily-task`): linked from the related lists.
- **Practice Log** (`/organise/practice-log`): linked from the Music related list. The Music results are read from the gym practice store, not from the Practice Log's own store, so the two may not show the same entries. Not confirmed by reading the Practice Log page.
- **Observation Trainer** (`/think/observation-trainer`): linked from the related lists for Drawing and art and Photo and film.
- **Activity log**: the Music save adds an entry (see [activity-log](../../personal/activity-log/README.md)).

## AI and external calls

- **No AI call** is made on the index or on any studio page.
- **Text the person types** on these pages: only the any-field name. It is kept in the browser and is sent to the AI only later, when the person uses an exercise that reads it (the exercise screens, not this page).
- **External services:** none.
- **Microphone and camera:** none on these two pages. The Record and listen tool and the Ear and Rhythm trainers are separate pages.

`eu-compliance-review` does not apply to these pages as they stand; it applies to the exercise and tool pages linked from them.

Architecture overview for the whole webui: [docs/webui/architecture.md](../../../webui/architecture.md).
