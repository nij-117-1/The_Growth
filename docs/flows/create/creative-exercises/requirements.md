# Creative Exercises: requirements

Status key: **Built** (the code does it), **Partial** (some of it is done), **Not built** (asked for but missing), **Unknown** (could not be confirmed by reading the code).

## Functional

- **CREATIVE-EXERCISES-FR-01: Six exercise cards.** Status: Built.
  - Acceptance: the page shows six cards, one per Create exercise, each with its title, one-line description, and "about N min".
  - Source: `webui/src/features/gym/create/components/CreateHub.tsx`; `webui/src/features/gym/create/exercises.ts`.

- **CREATIVE-EXERCISES-FR-02: Own screens for two exercises.** Status: Built.
  - Acceptance: the "Idea Gym" card opens `/create/idea-gym` and the "Idea Mixer" card opens `/create/mixer`. The other four open `/gym/x/<id>`.
  - Source: `webui/src/features/gym/create/components/CreateHub.tsx` (the `OWN_SCREENS` map).

- **CREATIVE-EXERCISES-FR-03: My progress link.** Status: Built.
  - Acceptance: the "My progress" button in the header goes to `/gym/progress`.
  - Source: `webui/src/features/gym/create/components/CreateHub.tsx`.

- **CREATIVE-EXERCISES-FR-04: Waiting banner.** Status: Built.
  - Acceptance: when at least one try has no result, a banner shows "One idea is waiting for a result: tell us what happened" (or the plural form), and its link jumps to `#create-tries`. When none is waiting, no banner shows.
  - Source: `webui/src/features/gym/create/components/CreateHub.tsx`.

- **CREATIVE-EXERCISES-FR-05: Add an idea to the try list.** Status: Built.
  - Acceptance: typing an idea and pressing "Add" adds it at the top of "Waiting for a result", the box empties, and "Added. Try it in real life, then tell us what happened." shows. An empty box does not add. Ideas over 300 characters are refused by the box limit.
  - Source: `webui/src/features/gym/create/components/Tries.tsx`; `webui/src/features/gym/create/actions.ts` (`addTryAction`); `webui/src/features/gym/create/lib/tries.ts` (`MAX_TRY`).

- **CREATIVE-EXERCISES-FR-06: Report what happened.** Status: Built.
  - Acceptance: a waiting item shows "What happened when you tried it?" and a "Save" button; saving moves the item to "Done" and shows "What happened: …". Text over 1000 characters is refused.
  - Source: `webui/src/features/gym/create/components/Tries.tsx` (`ReportTry`); `webui/src/features/gym/create/actions.ts` (`reportTryAction`).

- **CREATIVE-EXERCISES-FR-07: Delete with two taps.** Status: Built.
  - Acceptance: the first tap on "Delete" changes the label to "Tap again to delete this idea"; the second tap removes the item and its activity entry.
  - Source: `webui/src/features/gym/create/components/Tries.tsx` (`TryList`); `webui/src/features/gym/progress/components/ConfirmButton.tsx`; `webui/src/features/gym/create/actions.ts` (`deleteTryAction`).

- **CREATIVE-EXERCISES-FR-08: Waiting first, done collapsed.** Status: Built.
  - Acceptance: items without a result are listed first; finished items sit in a "Done (N)" group that is open only when nothing is waiting.
  - Source: `webui/src/features/gym/create/lib/tries.ts` (`splitTries`); `webui/src/features/gym/create/components/Tries.tsx`.

- **CREATIVE-EXERCISES-FR-09: Example ideas for an empty list.** Status: Built.
  - Acceptance: with no tries, three example buttons appear; tapping one fills the add box and adds nothing.
  - Source: `webui/src/features/gym/create/lib/tries.ts` (`EXAMPLE_TRIES`); `webui/src/features/gym/create/components/Tries.tsx`.

- **CREATIVE-EXERCISES-FR-10: Per-person lists.** Status: Built.
  - Acceptance: a person sees only their own try list; the owner comes from the sign-in on the server in every action.
  - Source: `webui/src/features/gym/create/lib/store.ts`; `webui/src/features/gym/create/actions.ts`.

- **CREATIVE-EXERCISES-FR-11: Sign-in required.** Status: Built.
  - Acceptance: opening `/create` while signed out redirects to `/login`, with the path kept as `next` when it is not `/dashboard`.
  - Source: `webui/src/app/(authenticated)/create/page.tsx`; `webui/src/features/identity/lib/auth-guard.ts`.

- **CREATIVE-EXERCISES-FR-12: Failed add or report keeps the text.** Status: Built.
  - Acceptance: if saving fails, the text stays in the box and the note "Could not save. Your idea is still in the box, so try again." (or the result form equivalent) shows.
  - Source: `webui/src/features/gym/create/components/Tries.tsx`.

- **CREATIVE-EXERCISES-FR-13: Failed delete message.** Status: Unknown.
  - Acceptance: a failed delete shows the person a message. Not confirmed: the delete action returns a failure flag, and the panel's handling of that flag was not traced.
  - Source: `webui/src/features/gym/create/actions.ts` (`deleteTryAction`); `webui/src/features/gym/progress/components/ConfirmButton.tsx`.

## Non-functional

- **CREATIVE-EXERCISES-NFR-01: Touch size on tablets and phones.** Status: Built.
  - Acceptance: text boxes and buttons are at least 44 px tall in the tablet and landscape range, and text is 16 px so the browser does not zoom on focus.
  - Source: `webui/src/app/(authenticated)/create/layout.tsx` (`TOUCH_SIZES`).

- **CREATIVE-EXERCISES-NFR-02: Keyboard and screen-reader support.** Status: Built.
  - Acceptance: every control can be reached by keyboard with a visible focus ring; error notes use the alert role.
  - Source: `webui/src/features/gym/create/components/CreateHub.tsx`; `webui/src/features/gym/create/components/Tries.tsx`.

- **CREATIVE-EXERCISES-NFR-03: Language.** Status: Unknown.
  - Acceptance: all on-screen text is English. The files read contain no translation layer; whether other languages are supported elsewhere was not checked.
  - Source: the on-screen strings in `CreateHub.tsx` and `Tries.tsx`.

- **CREATIVE-EXERCISES-NFR-04: Retention of tries.** Status: Partial.
  - Acceptance: the list is capped at 50 items; no time-based expiry exists. A retention period for the person's stored text is not set in this code.
  - Source: `webui/src/features/gym/create/lib/tries.ts` (`MAX_TRIES`).

- **CREATIVE-EXERCISES-NFR-05: Performance.** Status: Unknown.
  - Acceptance: the page loads the list in one read. No timing was measured.
  - Source: `webui/src/app/(authenticated)/create/page.tsx`.
