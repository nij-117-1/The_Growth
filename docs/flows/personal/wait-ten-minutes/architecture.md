# Wait ten minutes: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/feel/wait/page.tsx`): a server page. It sets the page title and renders the client screen. It reads no stored data.
- **Screen** (`webui/src/features/gym/feel/components/WaitTen.tsx`): the client component. It holds the draft, the clock, the phase, and the choice buttons. It is the only place that shows the words.
- **Wait rules** (`webui/src/features/gym/feel/lib/wait.ts`): the ten-minute length, the three choices, the stored-record schema, the countdown, the phase rule, and the rule that turns a final choice into a moment or a drill. It has no browser or server calls.
- **Browser store** (`webui/src/features/gym/feel/lib/wait-store.ts`): reads and writes the parked record in the tab's session storage under one key. It also lets the screen re-read when the record changes.
- **Shared screen parts**, from the Feel folder: the back link and help list (`BackToFeel.tsx`), the two-minute step timer (`TwoMinutes.tsx`), the radio chips (`Chip.tsx`), the safety note and practice line (`SafetyNote.tsx`), and the danger-word check (`lib/safety.ts`).
- **Action names and steps** (`webui/src/features/gym/feel/lib/calm.ts`): the steps shown for the "wait" action, and the rule that maps a before and after strength to better, same, or worse.
- **Server actions** (`webui/src/features/gym/feel/actions/inner.ts`): `saveMomentAction` and `recordDrillAction`. Both are server-only, check the session, and write through the per-user store.
- **Per-user store** (`webui/src/features/gym/feel/lib/inner-store.ts`), backed by the user-data store (`webui/src/features/user-data/lib/user-data-store.ts`).
- **Activity log** (`webui/src/features/activity-log/lib/store.ts`): receives one entry for each finished wait that has no strengths.

## Server and browser split

- **Browser only:** the words, the ten-minute clock, the phase, the strength before, the strength after (until the choice), and the two-minute step timer. Nothing is sent while the clock runs.
- **Server:** only when the person makes a choice. For "Do it calmly" or "Let it go" with both strengths set, the server stores a moment: the action name "wait", the change word, and the two strengths. In every other case it stores a drill record and an activity entry. The words are never sent.
- **Why it matters:** the words can stay private to the tab. The server learns only that a wait happened and how it changed.

## Request path

```
Person types words
  → browser: Park → write the record to session storage (no server call)
  → browser: clock ticks every quarter second while waiting (no server call)
  → browser: choice button pressed
      → if both strengths set and choice is send or drop:
          server action saveMomentAction → check session → store moment (no words)
      → otherwise:
          server action recordDrillAction("wait") → check session → activity entry
      → result is ignored if it fails (no message is shown)
  → browser: shows the matching "said" line for the choice
```

## Connections to other apps

- **Feeling patterns** reads the moments from the same per-user store. A "wait" moment appears there under the title "Cool down before you act" in "What usually helps you".
- **Feel** links here from its tile. This page links back to Feel.
- **Activity log** receives "Waited before acting" entries for waits without strengths.
- **Bounce back** and **Emotion check-in** share the same back link and help list, but store their data separately.

## AI and external calls

- **No AI model is called** by this page or its actions. The action file states that no AI is involved.
- **No personal words leave the tab** unless the person chooses a save that carries no words (see above).
- **Help lines:** the list comes from `webui/src/features/gym/feel/lib/helplines.ts`. The "Another country" link opens an external helpline directory in a new tab. Its address is taken from the same file and is not repeated here.
- **Danger-word check** runs in the browser on the words and gives a safety note. It does not call a service.
- **On failure:** a failed choice save shows nothing (see open questions). Nothing comes back from a model; the server returns no data for a save.
- **eu-compliance-review applies:** the app stores personal emotional data (strengths and change words for each saved moment). Review retention and the notice on the screen.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
