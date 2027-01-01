# Bounce back: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/bounce-back/page.tsx`): a server page. It checks the session, reads the person's saved reflections, and passes them to the screen. It sets the page title "Bounce back | Feeling Exercises".
- **Loading state** (`loading.tsx` in the same folder): a placeholder shown while the page loads. It names the step: "Loading your bounce-backs…".
- **Screen** (`webui/src/features/gym/feel/components/BounceBack.tsx`): the client component. It holds the list, the form, the tries, and the deletes. It also sets the next step and the progress line.
- **View rules** (`webui/src/features/gym/feel/lib/bounce-back-view.ts`): pure functions that split entries into open and tried, pick the next step, count progress, and list what a save still needs.
- **Server actions** (`webui/src/features/gym/feel/actions/inner.ts`): `saveBounceAction` (create), `tryBounceAction` (record the try), and `deleteInnerAction` with the kind "bounces" (delete). All three check the session first.
- **Rules and schema** (`webui/src/features/gym/feel/lib/calm.ts`): the `bounceSchema` (required and optional answers), the stored fields, and the size cap for the list.
- **Per-user store** (`webui/src/features/gym/feel/lib/inner-store.ts`), backed by the user-data store (`webui/src/features/user-data/lib/user-data-store.ts`).
- **Shared parts** (from the Feel folder): the back link (`BackToFeel.tsx`), the delete button with two taps (`Remove.tsx`), the safety note and practice line (`SafetyNote.tsx`), and the danger-word check (`lib/safety.ts`).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives "Tried again" on a try, and has its entry removed on delete.

## Server and browser split

- **Browser:** the draft answers, the "How did it go?" text for each entry, the list on screen, the next-step choice, and the progress line. The browser also runs the danger-word check on the text as it is typed.
- **Server:** checks the session, checks the answers again with the same schema, writes the entry to the person's file, and writes the activity entry. The screen then updates its list from the server's reply without reloading the page.
- **Why it matters:** the server is the only place that decides whether an entry is valid, so a browser cannot skip the "what happened" or "one small thing" rule.

## Request path

```
Page load
  → server: check session → read the person's reflections → pass list to screen
Save and try it
  → browser: form → server action saveBounceAction
  → server: check session → check answers with the schema → add entry at the top of the list
  → server: reply with the saved entry → browser adds it to "To try"
I tried it
  → browser: server action tryBounceAction(id, how it went)
  → server: check session → check the text length → set the try time → activity "Tried again"
  → browser: entry moves to "What I came back from"
Delete (two taps)
  → browser: deleteInnerAction("bounces", id)
  → server: check session → remove entry → remove activity entry
```

## Connections to other apps

- **Feel** links here from its tile and links back from this page.
- **Activity log** gets "Tried again" and loses the entry on delete.
- **Feeling patterns** shares the same per-user store file but does not read the reflections.

## AI and external calls

- **No AI model is called.** The server file states that no AI is involved, and the screen says "Saved to your account and not sent to any AI."
- **No external service** is called.
- **Danger-word check** runs in the browser and shows the safety note. Nothing is sent to a service for it.
- **On failure:** the person sees "Something went wrong. Your words are kept. Try again." or the server's message; the typed words stay on screen. Nothing comes back from a model.
- **eu-compliance-review applies:** the reflections are personal and may describe distress. Review retention, access, and the notice on the screen.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
