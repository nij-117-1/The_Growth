# Everyday Conversations: architecture

## The parts

- **Route page**: `webui/src/app/(authenticated)/communicate/everyday-talk/page.tsx`. Server component. Checks the person (`validateIdentity`), reads the saved feedback and, when `?plan=` is given, the saved plan. It passes both to the client component. It is not wrapped in `ToolSessions`.
- **Client component**: `webui/src/features/gym/feel/components/Talk.tsx`. Client component. Holds all screen state in memory: the chosen person, the situation, the draft, the messages, the feedback, the "push" setting, the saved and kept flags, the busy step, the safety flag, and the error.
- **Safety note and help**: `webui/src/features/gym/feel/components/SafetyNote.tsx`. Three components: `SafetyNote` (a `role="alert"` box shown when danger is suspected), `HelpNow` (a closed disclosure "I need help now" in the header), and `PracticeLine` (the footer note). `HelpList` lists helplines by country.
- **Helplines data**: `webui/src/features/gym/feel/lib/helplines.ts`. Lists helplines by country and the link to a helpline directory.
- **Local danger check**: `webui/src/features/gym/feel/lib/safety.ts` (`suggestsDanger`). A small pattern list run in the browser, so the safety note can show without a model call.
- **Server actions (model)**: `webui/src/features/gym/feel/actions/talk.ts`. `replyAction` (the other person's reply) and `talkFeedbackAction` (the coach's feedback). Both use the shared `ask` helper. The feedback action also writes the activity record.
- **Server actions (saved feedback and plans)**: `webui/src/features/people/actions.ts`. `saveTalkAction`, `deleteTalkAction`, and `planTryAction` (the "ask me in two days" plan, which calls the plan save function).
- **Stores**: `webui/src/features/people/lib/store.ts`. Two lists: `people.talks` (saved feedback) and `people.plans` (plans, shared with the Hard conversation planner).
- **Shapes and checks**: `webui/src/features/people/lib/model.ts` (the saved-feedback schema, the habit checks, and the plan schema) and `webui/src/features/gym/feel/types.ts` (the people list, the message schema, and the limits).
- **Pure flow rules**: `webui/src/features/gym/feel/lib/talk-flow.ts` (`canStart`, `startHint`, `turnProgress`). No I/O, so it runs in plain Node tests.
- **Person's chosen list**: `PEOPLE` in `gym/feel/types.ts` (twelve people, from "Partner" to "Someone else").
- **Saved feedback list**: `webui/src/features/people/components/SavedTalks.tsx`, with two-step delete from `TwoTapDelete.tsx`.

## Server and browser split

- **Browser**: the chat, the scene, the draft, the feedback on screen, and the local danger check. The chat is kept in memory only. Leaving the page clears it (the footer note says so).
- **Server**: the model calls, the identity check, the saved-feedback and plan writes, and the activity record.
- **Why it matters**: the chat is sent with each request, not stored on the server, so no conversation is kept on the account. Only the finished feedback is saved, and only when the person asks.

## Request paths

```
Page load
  → page.tsx: validateIdentity → talks.read (falls back to []) → plans.read (only with ?plan=)
  → Talk gets initialSaved and, if the plan exists, initialSituation (the plan's "about" text, up to 600 characters)

Send a line (or Start conversation)
  → replyAction(input): ask() → validateIdentity → zod check (talkSchema) → getLlmForCurrentUser
  → model call → { safetyConcern, reply }
  → browser appends the reply (cut to 1600 characters) and, if safetyConcern is true, shows the safety note

Finish and get feedback
  → talkFeedbackAction(input): ask() → model call → { safetyConcern, wentWell, tryInstead, sayThis }
  → if no safety concern: recordActivity with key gym:talk:<hash of the messages>
  → browser shows the feedback (each field cut to 600 characters for saving)

Save this feedback
  → saveTalkAction → record with a new id, who (the label), the three feedback texts, the habits (from the person's lines), and today's date
  → people.talks list (newest first, up to 50)

Try it for real: ask me in two days
  → planTryAction → savePlanAction with about "Try this with my <who>", say = the suggested line, follow-up two days later
  → people.plans list
```

Note: the identity check in `ask` runs inside its `try` block and returns an error object on any failure (see the open questions in `README.md`).

## Connections to other apps

- **Hard conversation**: its saved plans open here with `?plan=<id>`. The plan's "about" text fills the situation box. Plans created from the feedback here ("ask me in two days") show up in the same plan list.
- **Feel**: the page's back link goes to `/personal/feel`. The Feel code (`webui/src/features/gym/feel/`) holds this page's components and actions.
- **Activity log**: one record per feedback result with no safety concern (area `people`, label "Conversation practice").
- **Saved feedback habits**: `habitsOf` (in `people/lib/model.ts`) looks at the person's lines for three habits: a question, no "you always" or "you never", and saying what they feel or need. The screen calls these "clues", not a grade.

## AI and external calls

- **Other person's reply** (`replyAction`): sends the person's choice, the situation, the push setting, and the conversation as one line per message ("Writer:" for the person, "Other person:" for the other side). The model returns a safety flag and a reply of one to three sentences. Temperature 0.7. Default model tier.
- **Feedback** (`talkFeedbackAction`): sends the same input. The model returns a safety flag, what went well, one change, and one sentence the person could say. Temperature 0.7. The feedback says it is "not therapy" and gives no score or diagnosis.
- **Safety instruction**: every call adds the same rule: the safety flag is true only when the text suggests real danger. When it is true, the reply or the feedback asks the person to contact local emergency services or a trusted person.
- **What user data is sent**: the situation (up to 600 characters), who the person is talking to, and every message (the person's lines up to 800 characters each). The footer note says: "Your situation and messages are sent to your AI model."
- **What the person sees on failure**: the error text from the action, shown in the error box. For a thrown error the screen says "Something went wrong. Your text is kept. Try again.". The draft is kept.
- **eu-compliance-review applies**: personal text goes to a model, and saved feedback is kept on the account.

## Open questions

- The reply and feedback calls use the same temperature and default tier. The model name is not shown on the page.
- `talkSchema` checks that turns alternate, starting with the person. The client sends messages in that order; the order was not tested with a broken client.
