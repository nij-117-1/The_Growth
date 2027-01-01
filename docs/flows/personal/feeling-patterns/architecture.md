# Feeling patterns: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/patterns/page.tsx`): a server page. It checks the session, reads the calm records and the check-in history together, counts the patterns on the server using the current time, and passes the results to the screen. Sets the title "What helps me | Feeling Exercises".
- **Loading state** (`loading.tsx` in the same folder): two placeholder cards with the text "Counting your patterns…".
- **Screen** (`webui/src/features/gym/feel/components/Patterns.tsx`): the client component. It shows the lead line, the skill list, the check-in patterns, the weekly note form, and the monthly rating form. It also runs the skill ranking and the lead-line choice.
- **View rules** (`webui/src/features/gym/feel/lib/patterns-view.ts`): chooses the lead line (strongest skill, progress, or ready), the progress percentage, and the word for the change in strength.
- **Calm rules** (`webui/src/features/gym/feel/lib/calm.ts`): the skill list, the ranking of skills that helped, the pattern counts (on the server), the minimum of 10 check-ins, the five rating statements, and the five rating labels.
- **Stores:** the calm record store (`webui/src/features/gym/feel/lib/inner-store.ts`) and the check-in store (`webui/src/features/gym/feel/lib/store.ts`), both backed by the user-data store.
- **Server actions** (`webui/src/features/gym/feel/actions/inner.ts`): `saveNoteAction`, `saveRatingAction`, and `deleteInnerAction`. All check the session first.
- **Shared parts:** the back link (`BackToFeel.tsx`), the two-tap delete (`Remove.tsx`), the safety note (`SafetyNote.tsx`), the danger-word check (`lib/safety.ts`), the empty-state and page-header components (`webui/src/features/common/components/`).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives "Weekly noticing" entries for notes and loses them on delete.

## Server and browser split

- **Server:** reads the records, counts the check-in patterns (top feelings, top needs, most common family and weekday, four-week averages), and decides whether there are enough check-ins. It also runs all saves and deletes.
- **Browser:** ranks the skills from the calm records, chooses the lead line, draws the bars, and holds the note and rating drafts. It keeps the displayed lists in step with the server's reply.
- **Why it matters:** the counts are made once on the server, so the numbers match the stored records, and the page's clock is read on the server to avoid differences between the two sides.

## Request path

```
Page load
  → server: check session → read calm records and check-ins together
  → server: count patterns (null when fewer than 10 check-ins) using the server's time
  → browser: rank skills from the calm records → choose lead line → show cards
Save note
  → browser: server action saveNoteAction → check session → add note → activity "Weekly noticing"
  → browser: adds the note to the top of the list
Save rating
  → browser: server action saveRatingAction(five scores) → check session → replace this month's rating
  → browser: shows "Saved."
Delete (two taps)
  → browser: deleteInnerAction(kind, id or all) → server: remove records → remove activity entries
```

## Connections to other apps

- **Wait ten minutes** and **Emotion check-in** write the calm records this page counts. A wait with both strengths appears as "Cool down before you act". A check-in's matched action appears under its own title.
- **Emotion check-in** supplies the check-in history for the patterns card.
- **Activity log** receives "Weekly noticing" entries for notes.
- **Bounce back** shares the same store file but its records are not read here.

## AI and external calls

- **No AI model is called.** The calm rules file states that patterns are counted on the server without AI.
- **No external service** is called.
- **Danger-word check** runs in the browser on notes and shows the safety note.
- **On failure:** the person sees "Something went wrong. Try again." or the server's message under the header; the note and rating drafts stay on screen. Nothing comes back from a model.
- **eu-compliance-review applies:** notes and ratings are personal self-assessment and may describe feelings. Review the notice, retention, and access.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
